"""
Parseur du dump SQL — Collections Digitales (collections-digitales-omvs.org)

Structure simple : chaque document = 1 post WordPress de type `dflip`
(plugin DFlip — PDF flipbook). Métadonnées dans `_postmeta` (`_dflip_data`,
`_wp_attached_file`). Backup complet sur ce site (un seul fichier .gz).
"""
import os
from loguru import logger

from sql_gz_reader import iter_insert_rows, detect_table_prefix
from php_serialize_extractor import extract_pdf_path_from_dflip

BASE_URL = 'https://collections-digitales-omvs.org/wp-content/uploads'
DEFAULT_PREFIX = '215O6lzgB_'

KEPT_POST_TYPES = {'dflip', 'post', 'page'}
DOC_TYPE_BY_POST_TYPE = {'dflip': 'document', 'post': 'article', 'page': 'page'}

CATEGORIES_MAP = {
    "discours": "discours", "magazines": "magazines", "plaquettes": "plaquettes",
    "depliants": "depliants", "conventions": "conventions", "cartographies": "cartographies",
    "fonds-sonores": "fonds-sonores", "fonds sonores": "fonds-sonores",
    "album-photo": "photos", "album photo": "photos",
    "video": "videos", "bulletins-cda": "bulletins", "bulletins cda": "bulletins",
    "bulletins-gef": "bulletins", "presse": "presse", "journal": "presse",
    "newsletter": "newsletter", "actualite": "actualites", "actualité": "actualites",
    "gides": "guides", "communication": "communication", "manantali": "manantali",
    "diama": "diama", "pgir": "pgir",
}


def _map_collection(term_names: list[str]) -> str:
    for name in term_names:
        slug = CATEGORIES_MAP.get(name.lower().strip())
        if slug:
            return slug
    return 'collections'


def _resolve_file_url(rel_path: str) -> str:
    if not rel_path:
        return ''
    return rel_path if rel_path.startswith('http') else f"{BASE_URL}/{rel_path.lstrip('/')}"


def parse(dump_path: str, progress_cb=None) -> list[dict]:
    """Parse le dump Collections Digitales et retourne une liste de posts normalisés."""
    if not dump_path or not os.path.exists(dump_path):
        logger.warning(f"[collections] Dump introuvable : {dump_path}")
        return []

    prefix = detect_table_prefix(dump_path) or DEFAULT_PREFIX
    logger.info(f"[collections] Préfixe de table détecté : {prefix}")

    # ── 1. Posts retenus (dflip = cœur du site, + post/page) ────────────────
    posts: dict[int, dict] = {}
    for row in iter_insert_rows(dump_path, f"{prefix}posts"):
        if row.get('post_status') != 'publish':
            continue
        if row.get('post_type') not in KEPT_POST_TYPES:
            continue
        posts[row['ID']] = row
    logger.info(f"[collections] {len(posts)} posts retenus (dflip/post/page, publish)")

    # ── 2. Postmeta utiles uniquement ────────────────────────────────────────
    wanted_keys = {'_dflip_data', '_wp_attached_file', 'penci_post_views_count'}
    meta_map: dict[int, dict] = {}
    for row in iter_insert_rows(dump_path, f"{prefix}postmeta"):
        post_id = row.get('post_id')
        key = row.get('meta_key')
        if post_id in posts and key in wanted_keys:
            meta_map.setdefault(post_id, {})[key] = row.get('meta_value')

    # ── 3. Taxonomie (catégories/tags) ───────────────────────────────────────
    term_names: dict[int, str] = {}
    for row in iter_insert_rows(dump_path, f"{prefix}terms"):
        term_names[row['term_id']] = row.get('name', '')

    taxonomy_of: dict[int, tuple] = {}
    for row in iter_insert_rows(dump_path, f"{prefix}term_taxonomy"):
        taxonomy_of[row['term_taxonomy_id']] = (row['term_id'], row.get('taxonomy', ''))

    # 'dflip_category' = la vraie taxonomie utilisée par le plugin DFlip pour
    # classer les documents (Discours, Magazines, Cartographies...) — c'est
    # elle qui alimente le mapping vers les collections OMVS, pas 'category'.
    KEPT_TAXONOMIES = ('category', 'post_tag', 'dflip_category')

    post_terms: dict[int, list[str]] = {}
    for row in iter_insert_rows(dump_path, f"{prefix}term_relationships"):
        object_id = row.get('object_id')
        if object_id not in posts:
            continue
        term_id, taxonomy = taxonomy_of.get(row.get('term_taxonomy_id'), (None, ''))
        if term_id is None or taxonomy not in KEPT_TAXONOMIES:
            continue
        name = term_names.get(term_id, '')
        if name:
            post_terms.setdefault(object_id, []).append(name)

    # ── 4. Assemblage ─────────────────────────────────────────────────────────
    results = []
    for post_id, post in posts.items():
        meta = meta_map.get(post_id, {})
        terms = post_terms.get(post_id, [])

        fichier_rel = ''
        if meta.get('_dflip_data'):
            fichier_rel = extract_pdf_path_from_dflip(meta['_dflip_data'])
        if not fichier_rel:
            fichier_rel = meta.get('_wp_attached_file', '') or ''

        results.append({
            'wp_post_id': post_id,
            'wp_source': 'collections-digitales',
            'post_title': post.get('post_title', ''),
            'post_date': str(post.get('post_date', ''))[:10],
            'post_status': post.get('post_status', 'publish'),
            'post_type': post.get('post_type', 'dflip'),
            'meta': {
                'doc_type': DOC_TYPE_BY_POST_TYPE.get(post.get('post_type', ''), 'media'),
                'langue': 'fr',
                'auteurs': [],
                'mots_cles': terms,
                'categories': terms,
                'resume': '',
                'collection': _map_collection(terms),
                'fichier_url': _resolve_file_url(fichier_rel),
                'acces_chatbot': 'public',
                'vues_wp': int(meta.get('penci_post_views_count') or 0),
            },
        })

    if progress_cb:
        progress_cb('extract', 'progress', f"[collections] {len(results)} documents extraits", len(results), len(results))

    logger.success(f"[collections] {len(results)} documents prêts pour transformation")
    return results
