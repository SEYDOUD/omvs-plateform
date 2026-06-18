"""
Transformation : posts WordPress bruts → schéma MongoDB OMVS
"""
from datetime import datetime
from loguru import logger

SOURCE_COLLECTION_MAP = {
    'cda': 'resoludoc',
    'resoludoc': 'resoludoc',
    'collections': 'collections',
    'discours': 'discours',
    'photos': 'photos',
    'videos': 'videos',
    'audio': 'audio',
    'cartes': 'cartes',
    'magazines': 'magazines',
    'conventions': 'conventions',
}

TYPE_NORMALIZATION = {
    'rapport': 'rapport',
    'report': 'rapport',
    'etude': 'etude',
    'étude': 'etude',
    'study': 'etude',
    'convention': 'convention',
    'memoire': 'memoire',
    'mémoire': 'memoire',
    'these': 'these',
    'thèse': 'these',
    'thesis': 'these',
    'article': 'article',
    'note_technique': 'note_technique',
    'plan': 'plan',
    'discours': 'discours',
    'speech': 'discours',
    'photo': 'photo',
    'video': 'video',
    'audio': 'audio',
    'carte': 'carte',
    'map': 'carte',
    'magazine': 'magazine',
    'document': 'document',
}


def _normalize_date(date_str: str) -> str:
    if not date_str:
        return datetime.now().strftime('%Y-%m-%d')
    try:
        return str(date_str)[:10]
    except Exception:
        return datetime.now().strftime('%Y-%m-%d')


def _normalize_type(raw_type: str) -> str:
    if not raw_type:
        return 'document'
    return TYPE_NORMALIZATION.get(raw_type.lower().strip(), 'document')


def _resolve_source_collection(wp_source: str, meta_collection: str) -> str:
    col = meta_collection or wp_source or 'resoludoc'
    return SOURCE_COLLECTION_MAP.get(col.lower(), col.lower())


# wp_source brut → code court pour resoludocId + libellé long pour source_site
# (les deux pipelines .gz utilisent les libellés longs, le mock/MySQL legacy
#  utilise encore les codes courts 'cda'/'collections' → on supporte les deux)
SOURCE_SITE_CODE = {
    'cda': 'CDA', 'cda-omvs': 'CDA', 'resoludoc': 'CDA',
    'collections': 'COL', 'collections-digitales': 'COL',
}
SOURCE_SITE_LABEL = {
    'cda': 'cda-omvs', 'cda-omvs': 'cda-omvs', 'resoludoc': 'cda-omvs',
    'collections': 'collections-digitales', 'collections-digitales': 'collections-digitales',
}


def transform_post(post: dict) -> dict:
    """Transforme un post WP brut (mock, MySQL live ou dump .gz) en document MongoDB OMVS."""
    meta = post.get('meta', {})
    wp_id = post.get('wp_post_id', 0)
    wp_source = post.get('wp_source', 'cda')
    source_col = _resolve_source_collection(wp_source, meta.get('collection', ''))
    site_code = SOURCE_SITE_CODE.get(wp_source, 'CDA')
    source_site = SOURCE_SITE_LABEL.get(wp_source, wp_source)

    date_publication = _normalize_date(post.get('post_date'))
    # Date bibliographique d'édition (CDA surtout) ; à défaut, date de publication WP
    date_edition = meta.get('date_edition') or date_publication

    return {
        'resoludocId': f"WP_{site_code}_{wp_id:06d}",
        'wp_post_id': wp_id,
        'wp_source': wp_source,
        'source_site': source_site,

        # Contenu
        'titre': (post.get('post_title') or '').strip() or f"Document {wp_id}",
        'resume': (meta.get('resume') or '').strip(),

        # Métadonnées
        'dateEdition': date_publication,
        'date_edition': date_edition,
        'type': _normalize_type(meta.get('doc_type')),
        'collection': source_col,
        'source_collection': source_col,
        'categories': [c for c in (meta.get('categories') or []) if c and c.strip()],
        'langue': meta.get('langue', 'fr') or 'fr',
        'auteurs': [a for a in (meta.get('auteurs') or []) if a and a.strip()],
        'mots_cles': [k for k in (meta.get('mots_cles') or []) if k and k.strip()],
        'pays_associes': [p for p in (meta.get('pays_associes') or []) if p and p.strip()],

        # Champs bibliographiques (système bibliothèque CDA principalement)
        'num_accession': (meta.get('num_accession') or '').strip(),
        'localisation': (meta.get('localisation') or '').strip(),
        'editeur': (meta.get('editeur') or '').strip(),
        'ville_edition': (meta.get('ville_edition') or '').strip(),
        'collation': (meta.get('collation') or '').strip(),
        'isbn': (meta.get('isbn') or '').strip(),

        # Contrôle accès chatbot
        'acces_chatbot': meta.get('acces_chatbot', 'public') or 'public',

        # Fichier
        'fichier': {
            'url_wordpress': meta.get('fichier_url', ''),
            'minio_key': '',       # rempli par migrate_media.py
            'taille': 0,           # rempli par migrate_media.py
            'mime_type': 'application/pdf',
        },

        # Analytics historiques
        'vues_wp': int(meta.get('vues_wp', 0) or 0),

        # Indexation
        'indexe_es': False,
        'indexe_qdrant': False,

        # Timestamps
        'created_at': datetime.utcnow().isoformat(),
        'updated_at': datetime.utcnow().isoformat(),
    }


def transform(raw_posts: list[dict], progress_cb=None) -> list[dict]:
    """Transforme toute la liste de posts bruts."""
    total = len(raw_posts)
    docs = []

    if progress_cb:
        progress_cb('transform', 'start', f"Transformation de {total} posts", 0, total)

    errors = 0
    for i, post in enumerate(raw_posts):
        try:
            doc = transform_post(post)
            docs.append(doc)
        except Exception as e:
            errors += 1
            logger.warning(f"Erreur transformation post {post.get('wp_post_id')}: {e}")

        if progress_cb and (i + 1) % 20 == 0:
            progress_cb('transform', 'progress',
                        f"Transformé {i+1}/{total}", i + 1, total)

    if progress_cb:
        progress_cb('transform', 'done',
                    f"{len(docs)} documents transformés ({errors} erreurs)", len(docs), total)

    logger.success(f"Transformation : {len(docs)} docs OK, {errors} erreurs")
    return docs
