"""
Script de réparation : synchronise les minio_key depuis MinIO → MongoDB
(documents + media_items).

Pourquoi ce script ? migrate_media.migrate() upload les fichiers dans MinIO
mais ne met à jour que les docs en mémoire — pas la collection MongoDB
'documents'. Ce script reconstruit le minio_key selon le même pattern que
migrate_media et met à jour les deux collections.

Usage :
  python repair_minio_keys.py
"""
import os
from loguru import logger
from dotenv import load_dotenv
from pymongo import MongoClient
from minio import Minio

load_dotenv()

MONGODB_URI = os.getenv(
    'MONGODB_URI',
    'mongodb://omvs_admin:omvs_password_dev@mongodb:27017/omvs_db?authSource=admin',
)
MONGO_DB   = os.getenv('MONGO_DB', 'omvs_db')
BUCKET     = os.getenv('MINIO_BUCKET', 'omvs-documents')


def _get_minio_keys() -> set[str]:
    """Liste tous les objets du bucket MinIO et retourne leurs clés."""
    client = Minio(
        f"{os.getenv('MINIO_ENDPOINT','minio')}:{os.getenv('MINIO_PORT','9000')}",
        access_key=os.getenv('MINIO_USER', 'omvs_minio'),
        secret_key=os.getenv('MINIO_PASSWORD', 'omvs_minio_dev'),
        secure=os.getenv('MINIO_USE_SSL', 'false').lower() == 'true',
    )
    try:
        keys = {obj.object_name for obj in client.list_objects(BUCKET, recursive=True)}
        logger.info(f"MinIO : {len(keys)} objets trouvés dans '{BUCKET}'")
        return keys
    except Exception as e:
        logger.error(f"MinIO inaccessible : {e}")
        return set()


def _make_key(source_collection: str, date_edition: str, resoludoc_id: str) -> str:
    """Reconstitue le minio_key selon le pattern de migrate_media.py."""
    year = (date_edition or '2000')[:4]
    return f"{source_collection}/{year}/{resoludoc_id.lower()}.pdf"


def main():
    logger.info("=== repair_minio_keys.py : Synchronisation MinIO → MongoDB ===")

    minio_keys = _get_minio_keys()
    if not minio_keys:
        logger.error("Aucun objet MinIO trouvé — abandon.")
        return

    client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=10_000)
    db = client[MONGO_DB]

    # ── Étape 1 : récupérer tous les docs COL depuis MongoDB 'documents' ─────
    docs = list(db['documents'].find(
        {'source_site': 'collections-digitales'},
        {'resoludocId': 1, 'source_collection': 1, 'dateEdition': 1, 'fichier': 1},
    ))
    logger.info(f"{len(docs)} documents Collections Digitales lus")

    # ── Étape 2 : calculer les clés + mettre à jour 'documents' ─────────────
    docs_updated = 0
    docs_missing = 0  # fichier absent de MinIO
    key_map: dict[str, str] = {}  # resoludocId → minio_key

    doc_ops = []
    for doc in docs:
        rid    = doc['resoludocId']
        sc     = doc.get('source_collection', 'collections')
        de     = doc.get('dateEdition', '2000')
        key    = _make_key(sc, de, rid)
        key_map[rid] = key

        if key not in minio_keys:
            docs_missing += 1
            logger.debug(f"Absent MinIO : {key}")

        existing = (doc.get('fichier') or {}).get('minio_key', '')
        if existing != key:
            from pymongo import UpdateOne
            doc_ops.append(UpdateOne(
                {'_id': doc['_id']},
                {'$set': {'fichier.minio_key': key}},
            ))

    if doc_ops:
        result = db['documents'].bulk_write(doc_ops, ordered=False)
        docs_updated = result.modified_count
        logger.success(f"'documents' : {docs_updated} minio_key mis à jour")
    else:
        logger.info("'documents' : déjà à jour, rien à faire")

    logger.info(f"{docs_missing}/{len(docs)} fichiers absents de MinIO (PDFs non téléchargés)")

    # ── Étape 3 : mettre à jour 'media_items' ───────────────────────────────
    media_items = list(db['media_items'].find(
        {'resoludoc_id': {'$exists': True}},
        {'_id': 1, 'resoludoc_id': 1, 'fichier': 1},
    ))
    logger.info(f"{len(media_items)} media_items migres trouvés")

    from pymongo import UpdateOne
    media_ops = []
    for item in media_items:
        rid = item.get('resoludoc_id')
        if not rid or rid not in key_map:
            continue
        key = key_map[rid]
        existing = (item.get('fichier') or {}).get('minio_key', '')
        if existing != key:
            media_ops.append(UpdateOne(
                {'_id': item['_id']},
                {'$set': {'fichier.minio_key': key}},
            ))

    if media_ops:
        result = db['media_items'].bulk_write(media_ops, ordered=False)
        logger.success(f"'media_items' : {result.modified_count} minio_key mis à jour")
    else:
        logger.info("'media_items' : déjà à jour, rien à faire")

    client.close()
    logger.success(
        f"Réparation terminée — {docs_updated} docs / {len(media_ops)} media_items corrigés"
        f" ({docs_missing} fichiers absents de MinIO)"
    )


if __name__ == '__main__':
    main()
