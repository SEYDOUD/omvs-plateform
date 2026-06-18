"""
Chargement des Collections Digitales dans MongoDB
— collections  +  media_items

Après la migration médias (migrate_media.py), les docs Collections Digitales
ont leurs minio_key remplis. On les groupe par slug de collection pour :
  1. Upsert des Collection (nom, type, couleur, icône…)
  2. Upsert des MediaItem liés à chaque collection

Clé d'idempotence :  resoludoc_id  sur media_items,  slug  sur collections.
"""
import os
from datetime import datetime
from loguru import logger
from pymongo import MongoClient, UpdateOne
from pymongo.errors import BulkWriteError
from bson import ObjectId

BATCH_SIZE = 100

# ── Métadonnées des collections (nom affiché, couleur, icône, type…) ─────────
COLLECTION_META: dict[str, dict] = {
    'discours': {
        'nom': 'Discours',
        'description': 'Discours et allocutions officiels de l\'OMVS',
        'icone': '🎤',
        'couleur': '#ec4899',
        'type': 'discours',
        'ordre': 1,
    },
    'magazines': {
        'nom': 'Magazines',
        'description': 'Magazines et publications périodiques de l\'OMVS',
        'icone': '📰',
        'couleur': '#ef4444',
        'type': 'magazine',
        'ordre': 2,
    },
    'bulletins': {
        'nom': 'Bulletins',
        'description': 'Bulletins CDA et GEF de l\'OMVS',
        'icone': '📋',
        'couleur': '#f97316',
        'type': 'magazine',
        'ordre': 3,
    },
    'conventions': {
        'nom': 'Conventions',
        'description': 'Conventions et accords internationaux de l\'OMVS',
        'icone': '📜',
        'couleur': '#6366f1',
        'type': 'convention',
        'ordre': 4,
    },
    'cartographies': {
        'nom': 'Cartographies',
        'description': 'Cartes et données géographiques du bassin du fleuve Sénégal',
        'icone': '🗺️',
        'couleur': '#06b6d4',
        'type': 'carte',
        'ordre': 5,
    },
    'photos': {
        'nom': 'Album Photo',
        'description': 'Archives photographiques de l\'OMVS',
        'icone': '📷',
        'couleur': '#3b82f6',
        'type': 'photo',
        'ordre': 6,
    },
    'videos': {
        'nom': 'Vidéos',
        'description': 'Productions vidéo et archives audiovisuelles de l\'OMVS',
        'icone': '🎬',
        'couleur': '#8b5cf6',
        'type': 'video',
        'ordre': 7,
    },
    'fonds-sonores': {
        'nom': 'Fonds Sonores',
        'description': 'Archives sonores et enregistrements audio de l\'OMVS',
        'icone': '🎵',
        'couleur': '#f59e0b',
        'type': 'audio',
        'ordre': 8,
    },
    'plaquettes': {
        'nom': 'Plaquettes',
        'description': 'Plaquettes et brochures institutionnelles de l\'OMVS',
        'icone': '📄',
        'couleur': '#84cc16',
        'type': 'document',
        'ordre': 9,
    },
    'depliants': {
        'nom': 'Dépliants',
        'description': 'Dépliants et flyers de communication de l\'OMVS',
        'icone': '📄',
        'couleur': '#a3e635',
        'type': 'document',
        'ordre': 10,
    },
    'presse': {
        'nom': 'Revue de Presse',
        'description': 'Coupures de presse et articles de journaux sur l\'OMVS',
        'icone': '📰',
        'couleur': '#64748b',
        'type': 'document',
        'ordre': 11,
    },
    'newsletter': {
        'nom': 'Newsletter',
        'description': 'Newsletters et lettres d\'information de l\'OMVS',
        'icone': '✉️',
        'couleur': '#06b6d4',
        'type': 'document',
        'ordre': 12,
    },
    'actualites': {
        'nom': 'Actualités',
        'description': 'Articles d\'actualité et nouvelles de l\'OMVS',
        'icone': '📢',
        'couleur': '#10b981',
        'type': 'document',
        'ordre': 13,
    },
    'guides': {
        'nom': 'Guides',
        'description': 'Guides pratiques et manuels de l\'OMVS',
        'icone': '📚',
        'couleur': '#1a56b0',
        'type': 'document',
        'ordre': 14,
    },
    'communication': {
        'nom': 'Communication',
        'description': 'Documents de communication institutionnelle de l\'OMVS',
        'icone': '📣',
        'couleur': '#f59e0b',
        'type': 'document',
        'ordre': 15,
    },
    'manantali': {
        'nom': 'Manantali',
        'description': 'Documents relatifs au barrage de Manantali',
        'icone': '🏗️',
        'couleur': '#1a56b0',
        'type': 'document',
        'ordre': 16,
    },
    'diama': {
        'nom': 'Diama',
        'description': 'Documents relatifs au barrage de Diama',
        'icone': '💧',
        'couleur': '#0ea5e9',
        'type': 'document',
        'ordre': 17,
    },
    'pgir': {
        'nom': 'PGIR',
        'description': 'Plan de Gestion Intégrée des Ressources en eau du fleuve Sénégal',
        'icone': '📊',
        'couleur': '#3d8c14',
        'type': 'document',
        'ordre': 18,
    },
    'collections': {
        'nom': 'Collections',
        'description': 'Autres documents des collections digitales de l\'OMVS',
        'icone': '📁',
        'couleur': '#1a6b3a',
        'type': 'document',
        'ordre': 99,
    },
}

# Mapping type collection → type MediaItem (enum Mongoose)
# Les MediaItem ont le sous-ensemble : photo | video | audio | document | carte
_COL_TYPE_TO_MEDIA_TYPE: dict[str, str] = {
    'photo':      'photo',
    'video':      'video',
    'audio':      'audio',
    'carte':      'carte',
    'discours':   'document',
    'magazine':   'document',
    'convention': 'document',
    'document':   'document',
}


def _safe_date(date_str: str | None) -> datetime:
    """Convertit 'YYYY-MM-DD' en datetime UTC ; retourne maintenant si invalide."""
    if date_str:
        try:
            return datetime.strptime(date_str[:10], '%Y-%m-%d')
        except ValueError:
            pass
    return datetime.utcnow()


def load(docs: list[dict], progress_cb=None) -> dict:
    """
    Upsert des Collection + MediaItem dans MongoDB pour tous les documents
    provenant du site collections-digitales.

    Cette étape doit être appelée **après** migrate_media.migrate() afin
    que les champs doc['fichier']['minio_key'] / ['taille'] soient remplis.
    """
    col_docs = [d for d in docs if d.get('source_site') == 'collections-digitales']

    if not col_docs:
        logger.info("[load_collections] Aucun document Collections Digitales → étape ignorée")
        if progress_cb:
            progress_cb('load_collections', 'done',
                        "Aucun document Collections Digitales à charger", 0, 0)
        return {'collections_upserted': 0, 'media_items_upserted': 0}

    total = len(col_docs)
    logger.info(f"[load_collections] {total} documents Collections Digitales à traiter")

    if progress_cb:
        progress_cb('load_collections', 'start',
                    f"Chargement de {total} docs → collections + media_items", 0, total)

    uri = os.getenv(
        'MONGODB_URI',
        'mongodb://omvs_admin:omvs_password_dev@mongodb:27017/omvs_db?authSource=admin',
    )
    client = MongoClient(uri, serverSelectionTimeoutMS=10_000)
    db = client[os.getenv('MONGO_DB', 'omvs_db')]

    # ── Index de travail ────────────────────────────────────────────────────
    db['collections'].create_index('slug', unique=True, background=True)
    # sparse=True → ignore les documents sans resoludoc_id (ex. médias créés manuellement)
    db['media_items'].create_index('resoludoc_id', unique=True, sparse=True, background=True)
    db['media_items'].create_index('collection_slug', background=True)

    # ── Étape 1 : upsert des Collections ────────────────────────────────────
    slugs_seen: set[str] = {d.get('collection') or 'collections' for d in col_docs}

    coll_ops = []
    for slug in slugs_seen:
        meta = COLLECTION_META.get(slug, COLLECTION_META['collections']).copy()
        coll_ops.append(UpdateOne(
            {'slug': slug},
            {
                '$setOnInsert': {
                    'created_at': datetime.utcnow(),
                    'slug': slug,
                },
                '$set': {
                    'nom':          meta['nom'],
                    'description':  meta['description'],
                    'icone':        meta['icone'],
                    'couleur':      meta['couleur'],
                    'type':         meta['type'],
                    'ordre':        meta['ordre'],
                    'acces_chatbot': 'public',
                    'source':       'migration-wp',
                    'updated_at':   datetime.utcnow(),
                },
            },
            upsert=True,
        ))

    try:
        db['collections'].bulk_write(coll_ops, ordered=False)
        logger.info(f"[load_collections] {len(slugs_seen)} collections upsertées")
    except BulkWriteError as bwe:
        logger.warning(f"[load_collections] BulkWrite collections partiel : {bwe.details}")

    # Récupérer les ObjectId (nécessaires pour le champ collection_id de MediaItem)
    slug_to_id: dict[str, ObjectId] = {
        col['slug']: col['_id']
        for col in db['collections'].find({'slug': {'$in': list(slugs_seen)}})
    }

    # ── Étape 2 : upsert des MediaItems ─────────────────────────────────────
    media_ops = []
    for i, doc in enumerate(col_docs):
        slug = doc.get('collection') or 'collections'
        col_id = slug_to_id.get(slug)
        if not col_id:
            logger.warning(f"[load_collections] Collection introuvable pour slug '{slug}' — skipped")
            continue

        col_meta = COLLECTION_META.get(slug, COLLECTION_META['collections'])
        media_type = _COL_TYPE_TO_MEDIA_TYPE.get(col_meta.get('type', 'document'), 'document')

        fichier = doc.get('fichier') or {}
        categorie = ''
        categories = doc.get('categories') or []
        if categories:
            categorie = categories[0]

        media_item = {
            'collection_id':   col_id,
            'collection_slug': slug,
            'titre':           doc.get('titre', ''),
            'description':     (doc.get('resume') or '')[:500],
            'categorie':       categorie,
            'sous_categorie':  '',
            'tags':            doc.get('mots_cles') or [],
            'type':            media_type,
            'fichier': {
                'minio_key':  fichier.get('minio_key', ''),
                'mime_type':  fichier.get('mime_type', 'application/pdf'),
                'taille':     int(fichier.get('taille') or 0),
            },
            'date':           _safe_date(doc.get('dateEdition')),
            'acces_chatbot':  doc.get('acces_chatbot', 'public'),
            'ordre':          i,
            # Champs de liaison (hors schéma Mongoose mais utiles pour debug/re-sync)
            'wp_post_id':     doc.get('wp_post_id'),
            'resoludoc_id':   doc.get('resoludocId'),
            'updated_at':     datetime.utcnow(),
        }

        media_ops.append(UpdateOne(
            {'resoludoc_id': doc['resoludocId']},
            {
                '$setOnInsert': {'created_at': datetime.utcnow()},
                '$set': media_item,
            },
            upsert=True,
        ))

        if progress_cb and (i + 1) % 50 == 0:
            progress_cb('load_collections', 'progress',
                        f"Media items : {i+1}/{total}", i + 1, total)

    media_upserted = 0
    media_errors = 0
    for batch_start in range(0, len(media_ops), BATCH_SIZE):
        batch = media_ops[batch_start: batch_start + BATCH_SIZE]
        try:
            result = db['media_items'].bulk_write(batch, ordered=False)
            media_upserted += result.upserted_count + result.modified_count
        except BulkWriteError as bwe:
            media_errors += len(bwe.details.get('writeErrors', []))
            logger.warning(f"[load_collections] BulkWrite media_items partiel : {bwe.details}")

    client.close()

    summary = {
        'collections_upserted': len(coll_ops),
        'media_items_upserted': media_upserted,
        'media_items_errors':   media_errors,
    }
    logger.success(
        f"[load_collections] {len(coll_ops)} collections + {media_upserted} média items chargés"
        f" ({media_errors} erreurs)"
    )

    if progress_cb:
        progress_cb(
            'load_collections', 'done',
            f"{len(coll_ops)} collections + {media_upserted} médias chargés",
            total, total,
        )

    return summary
