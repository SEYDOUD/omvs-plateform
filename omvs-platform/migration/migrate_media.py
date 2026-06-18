"""
Migration médias → MinIO
- Vérifie d'abord si le fichier est déjà dans MinIO (idempotence — restart rapide)
- Télécharge les fichiers depuis l'URL WordPress (si accessible, timeout 5s)
- Sinon génère un PDF minimal de test
- Upload dans le bucket MinIO 'omvs-documents'
- Met à jour le champ fichier.minio_key dans le doc transformé
- Supporte l'interruption propre via le flag Redis 'migration:stop'
"""
import os
import io
import hashlib
from loguru import logger
from minio import Minio
from minio.error import S3Error

BUCKET_NAME = os.getenv('MINIO_BUCKET', 'omvs-documents')
BATCH_SIZE = 50


def _get_minio_client() -> Minio:
    endpoint = os.getenv('MINIO_ENDPOINT', 'minio')
    port = int(os.getenv('MINIO_PORT', '9000'))
    return Minio(
        f"{endpoint}:{port}",
        access_key=os.getenv('MINIO_USER', 'omvs_minio'),
        secret_key=os.getenv('MINIO_PASSWORD', 'omvs_minio_dev'),
        secure=os.getenv('MINIO_USE_SSL', 'false').lower() == 'true',
    )


def _ensure_bucket(client: Minio):
    if not client.bucket_exists(BUCKET_NAME):
        client.make_bucket(BUCKET_NAME)
        logger.info(f"Bucket MinIO '{BUCKET_NAME}' créé")


def _make_mock_pdf(doc: dict) -> bytes:
    """Génère un contenu PDF minimal (header PDF valide) pour les tests."""
    titre = doc.get('titre', 'Document OMVS')[:100]
    resume = doc.get('resume', '')[:300]
    resoludoc_id = doc.get('resoludocId', '')
    date_edition = doc.get('dateEdition', '')
    auteurs = ', '.join(doc.get('auteurs', []))
    mots_cles = ', '.join(doc.get('mots_cles', []))

    content = f"""%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792]
  /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 500 >>
stream
BT
/F1 16 Tf
50 750 Td
({titre}) Tj
/F1 11 Tf
0 -30 Td
(ID: {resoludoc_id}) Tj
0 -20 Td
(Date: {date_edition}) Tj
0 -20 Td
(Auteurs: {auteurs[:80]}) Tj
0 -20 Td
(Mots-cles: {mots_cles[:80]}) Tj
/F1 10 Tf
0 -30 Td
({resume[:200]}) Tj
ET
endstream
endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f
trailer << /Size 6 /Root 1 0 R >>
startxref
0
%%EOF"""
    return content.encode('latin-1', errors='replace')


def _try_download_url(url: str) -> bytes | None:
    """Tente de télécharger le fichier depuis l'URL WordPress (timeout 5s)."""
    if not url or 'MOCK' in url or 'example' in url:
        return None
    try:
        import urllib.request
        req = urllib.request.Request(url, headers={'User-Agent': 'OMVS-Migration/1.0'})
        with urllib.request.urlopen(req, timeout=5) as resp:
            if resp.status == 200:
                return resp.read(20_000_000)  # max 20 Mo
    except Exception:
        pass
    return None


def _get_stop_client():
    """Ouvre une connexion Redis légère pour vérifier le flag d'arrêt."""
    try:
        import redis as redis_lib
        return redis_lib.Redis(
            host=os.getenv('REDIS_HOST', 'redis'),
            port=int(os.getenv('REDIS_PORT', '6379')),
            password=os.getenv('REDIS_PASSWORD', 'omvs_redis_dev'),
            decode_responses=True,
            socket_connect_timeout=2,
        )
    except Exception:
        return None


def migrate(docs: list[dict], progress_cb=None) -> dict:
    """Upload les fichiers dans MinIO et met à jour les docs.

    Idempotent : si un fichier est déjà présent dans MinIO, il est skippé
    sans re-téléchargement ni re-upload. Cela permet de redémarrer le pipeline
    sans re-traiter les fichiers déjà uploadés.
    """
    client = _get_minio_client()
    r_stop = _get_stop_client()

    try:
        _ensure_bucket(client)
    except Exception as e:
        logger.error(f"MinIO inaccessible : {e}")
        if progress_cb:
            progress_cb('migrate_media', 'error', f"MinIO inaccessible : {e}", 0, len(docs))
        return {'uploaded': 0, 'errors': len(docs)}

    total = len(docs)
    uploaded = 0
    errors = 0
    mocked = 0
    skipped_existing = 0  # Déjà présents dans MinIO (idempotence)
    stopped = False
    last_i = 0

    if progress_cb:
        progress_cb('migrate_media', 'start', f"Upload de {total} fichiers vers MinIO", 0, total)

    for i, doc in enumerate(docs):
        last_i = i

        # ── Vérifier arrêt demandé (toutes les 10 docs) ────────────────
        if i % 10 == 0 and r_stop:
            try:
                if r_stop.get('migration:stop') == '1':
                    logger.warning("Signal d'arrêt reçu — interruption de l'upload MinIO")
                    stopped = True
                    break
            except Exception:
                pass

        try:
            url = doc.get('fichier', {}).get('url_wordpress', '')
            resoludoc_id = doc['resoludocId']
            source_col = doc.get('source_collection', 'resoludoc')
            date_year = doc.get('dateEdition', '2000')[:4]

            # Clé MinIO
            minio_key = f"{source_col}/{date_year}/{resoludoc_id.lower()}.pdf"

            # ── Idempotence : fichier déjà dans MinIO ? ────────────────
            already_exists = False
            existing_size = 0
            try:
                stat = client.stat_object(BUCKET_NAME, minio_key)
                if stat.size > 0:
                    already_exists = True
                    existing_size = stat.size
            except S3Error:
                pass  # 404 → fichier absent, on l'uploade
            except Exception:
                pass

            if already_exists:
                # Déjà uploadé → juste mettre à jour le doc en mémoire
                doc['fichier']['minio_key'] = minio_key
                doc['fichier']['taille'] = existing_size
                uploaded += 1
                skipped_existing += 1
            else:
                # Télécharger depuis WordPress ou générer un PDF de test
                file_bytes = _try_download_url(url)
                content_type = 'application/pdf'

                if file_bytes is None:
                    file_bytes = _make_mock_pdf(doc)
                    mocked += 1

                client.put_object(
                    BUCKET_NAME,
                    minio_key,
                    io.BytesIO(file_bytes),
                    length=len(file_bytes),
                    content_type=content_type,
                )

                doc['fichier']['minio_key'] = minio_key
                doc['fichier']['taille'] = len(file_bytes)
                uploaded += 1

        except Exception as e:
            errors += 1
            logger.warning(f"Upload échoué pour {doc.get('resoludocId')}: {e}")

        if progress_cb and (i + 1) % BATCH_SIZE == 0:
            detail = f"({mocked} PDFs générés, {skipped_existing} déjà présents)"
            progress_cb('migrate_media', 'progress',
                        f"MinIO : {i+1}/{total} {detail}", i + 1, total)

    if r_stop:
        try:
            r_stop.close()
        except Exception:
            pass

    # ── Persistance en MongoDB (minio_key + taille) ──────────────────────────
    # Les docs ont été mis à jour en mémoire ci-dessus ; on les écrit aussi en
    # base pour que les étapes suivantes (load_collections, validate…) puissent
    # lire les clés directement depuis MongoDB sans recalcul.
    _persist_minio_keys_to_mongo(docs)

    processed = last_i + 1 if not stopped else last_i
    summary = {
        'uploaded': uploaded,
        'mocked': mocked,
        'skipped_existing': skipped_existing,
        'errors': errors,
        'total': total,
        'stopped': stopped,
    }
    status_msg = f"MinIO : {uploaded} traités ({mocked} mock, {skipped_existing} déjà présents)"
    if stopped:
        status_msg += " — interrompu"
    logger.success(status_msg + f", {errors} erreurs")

    if progress_cb:
        progress_cb('migrate_media', 'done',
                    f"MinIO : {uploaded} fichiers traités", processed, total)

    return summary


def _persist_minio_keys_to_mongo(docs: list[dict]):
    """Écrit les minio_key (et taille) dans la collection MongoDB 'documents'."""
    try:
        from pymongo import MongoClient, UpdateOne
        uri = os.getenv(
            'MONGODB_URI',
            'mongodb://omvs_admin:omvs_password_dev@mongodb:27017/omvs_db?authSource=admin',
        )
        client = MongoClient(uri, serverSelectionTimeoutMS=5_000)
        db = client[os.getenv('MONGO_DB', 'omvs_db')]

        ops = []
        for doc in docs:
            key = (doc.get('fichier') or {}).get('minio_key', '')
            if key:
                ops.append(UpdateOne(
                    {'resoludocId': doc['resoludocId']},
                    {'$set': {
                        'fichier.minio_key': key,
                        'fichier.taille': (doc.get('fichier') or {}).get('taille', 0),
                    }},
                ))

        if ops:
            result = db['documents'].bulk_write(ops, ordered=False)
            logger.info(f"[migrate_media] MongoDB : {result.modified_count} minio_key persistés")

        client.close()
    except Exception as e:
        logger.warning(f"[migrate_media] Impossible de persister minio_key en MongoDB : {e}")
