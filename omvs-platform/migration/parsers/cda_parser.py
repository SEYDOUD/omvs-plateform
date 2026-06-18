"""
Parseur du dump SQL — CDA-OMVS (cda-omvs.org)

Système de bibliothèque documentaire (Toolset/WPCF) bien plus complexe que
Collections Digitales : chaque fiche = 1 post (post_type='post') + souvent
1 post enfant (post_type='attachment', post_parent=ID) qui porte le PDF.

Deux formats de saisie coexistent :
  - récent (post 2019)  → champs structurés en postmeta `wpcf-*`
  - legacy (avant 2019) → champs en HTML brut dans post_content

Le backup actuel est PARTIEL (272 posts sur ~27 000) : UpdraftPlus a réparti
les grosses tables sur plusieurs fichiers .gz. `parse()` accepte donc une
liste de chemins (ou une chaîne séparée par des virgules) — dès que d'autres
fichiers du même backup arrivent, il suffit de les ajouter à la liste pour
récupérer le reste des fiches, sans changer le code.
"""
import os
import re
from datetime import datetime, timezone
from loguru import logger

from sql_gz_reader import iter_insert_rows, detect_table_prefix
from html_field_extractor import extract_html_field, extract_pdf_url_from_html

BASE_URL = 'https://cda-omvs.org/wp-content/uploads'
DEFAULT_PREFIX = 'ru20sQoW9_'

# meta_key WPCF (postes "récents") → nom de champ interne
WPCF_KEYS = {
    'wpcf-num-accession': 'num_accession',
    'wpcf-localisation': 'localisation',
    'wpcf-collectivite-auteur': 'auteur_collectivite',
    'wpcf-date-edition': 'date_edition_ts',
    'wpcf-ville-edition': 'ville_edition',
    'wpcf-collations': 'collation',
    'wpcf-editeur-s': 'editeur',
    'wpcf-isbn': 'isbn',
}

TAXONOMIES_KEPT = {'category', 'post_tag', 'pays', 'agri1', 'agri2', 'wpfd-category', 'type-archive'}

CATEGORIES_MAP = {
    "videotheque": "videos", "cartotheque": "cartographies", "galerie-photo": "photos",
    "actualites": "actualites", "omvs-doc": "documents", "resoludocs": "documents",
    "accord-cadres": "conventions",
}


def _normalize_paths(dump_paths) -> list[str]:
    if isinstance(dump_paths, str):
        dump_paths = [p.strip() for p in dump_paths.split(',') if p.strip()]
    existing = [p for p in dump_paths if p and os.path.exists(p)]
    missing = [p for p in dump_paths if p and p not in existing]
    for p in missing:
        logger.warning(f"[cda] Fichier de dump introuvable, ignoré : {p}")
    return existing


def _map_collection(categories: list[str]) -> str:
    for c in categories:
        slug = CATEGORIES_MAP.get(c.lower().strip())
        if slug:
            return slug
    return 'documents'


def _ts_to_iso(ts) -> str:
    try:
        return datetime.fromtimestamp(int(ts), tz=timezone.utc).strftime('%Y-%m-%d')
    except Exception:
        return ''


def _resolve_file_url(rel_path: str) -> str:
    if not rel_path:
        return ''
    return rel_path if rel_path.startswith('http') else f"{BASE_URL}/{rel_path.lstrip('/')}"


def parse(dump_paths, progress_cb=None) -> list[dict]:
    """
    Parse un ou plusieurs dumps CDA (mêmes tables réparties sur plusieurs
    fichiers .gz) et retourne une liste de fiches normalisées.
    """
    paths = _normalize_paths(dump_paths)
    if not paths:
        logger.warning(f"[cda] Aucun fichier de dump disponible parmi : {dump_paths}")
        return []

    prefix = detect_table_prefix(paths[0]) or DEFAULT_PREFIX
    logger.info(f"[cda] Préfixe de table détecté : {prefix} ({len(paths)} fichier(s) de dump)")

    # ── 1. Posts (fiches) + attachments (PDF rattachés) ─────────────────────
    posts: dict[int, dict] = {}
    attachments_by_parent: dict[int, dict] = {}
    for path in paths:
        for row in iter_insert_rows(path, f"{prefix}posts"):
            if row.get('post_status') != 'publish':
                continue
            ptype = row.get('post_type')
            if ptype == 'post':
                posts[row['ID']] = row
            elif ptype == 'attachment':
                parent = row.get('post_parent')
                if parent:
                    attachments_by_parent.setdefault(parent, row)

    logger.info(f"[cda] {len(posts)} fiches bibliographiques / {len(attachments_by_parent)} PDF rattachés")

    # ── 2. Postmeta : wpcf-* sur les fiches, _wp_attached_file sur les attachments ─
    attachment_ids = {a['ID'] for a in attachments_by_parent.values()}
    meta_map: dict[int, dict] = {}
    for path in paths:
        for row in iter_insert_rows(path, f"{prefix}postmeta"):
            pid = row.get('post_id')
            key = row.get('meta_key')
            if pid in posts and key in WPCF_KEYS:
                meta_map.setdefault(pid, {})[WPCF_KEYS[key]] = row.get('meta_value')
            elif pid in attachment_ids and key == '_wp_attached_file':
                meta_map.setdefault(pid, {})['_wp_attached_file'] = row.get('meta_value')

    # ── 3. Taxonomies (sujets, mots-clés, pays, classification agriculture) ─
    term_names: dict[int, str] = {}
    for path in paths:
        for row in iter_insert_rows(path, f"{prefix}terms"):
            term_names[row['term_id']] = row.get('name', '')

    taxonomy_of: dict[int, tuple] = {}
    for path in paths:
        for row in iter_insert_rows(path, f"{prefix}term_taxonomy"):
            taxonomy_of[row['term_taxonomy_id']] = (row['term_id'], row.get('taxonomy', ''))

    post_terms: dict[int, dict[str, list[str]]] = {}
    for path in paths:
        for row in iter_insert_rows(path, f"{prefix}term_relationships"):
            object_id = row.get('object_id')
            if object_id not in posts:
                continue
            term_id, taxonomy = taxonomy_of.get(row.get('term_taxonomy_id'), (None, ''))
            if term_id is None or taxonomy not in TAXONOMIES_KEPT:
                continue
            name = term_names.get(term_id, '')
            if name:
                post_terms.setdefault(object_id, {}).setdefault(taxonomy, []).append(name)

    # ── 4. Assemblage : fusion wpcf / legacy HTML / attachment ──────────────
    results = []
    for post_id, post in posts.items():
        meta = meta_map.get(post_id, {})
        terms = post_terms.get(post_id, {})
        categories = terms.get('category', [])
        mots_cles = terms.get('post_tag', [])
        pays = terms.get('pays', [])
        content = post.get('post_content', '') or ''

        is_legacy = 'localisation' not in meta

        if is_legacy:
            num_accession = extract_html_field(content, 'Numéro accession') or post.get('post_title', '')
            localisation  = extract_html_field(content, 'Localisation')
            auteur        = extract_html_field(content, 'Collectivité auteur') or extract_html_field(content, 'Auteur')
            collation     = extract_html_field(content, 'Collation')
            isbn          = extract_html_field(content, 'ISBN')
            ville_edition = extract_html_field(content, "Lieu d'édition") or extract_html_field(content, 'Ville')
            editeur       = extract_html_field(content, 'Éditeur') or extract_html_field(content, 'Editeur')
            resume        = extract_html_field(content, 'Résumé')
            date_edition  = ''
            fichier_rel   = extract_pdf_url_from_html(content)
        else:
            num_accession = meta.get('num_accession', '') or post.get('post_title', '')
            localisation  = meta.get('localisation', '')
            auteur        = meta.get('auteur_collectivite', '')
            collation     = meta.get('collation', '')
            isbn          = meta.get('isbn', '')
            ville_edition = meta.get('ville_edition', '')
            editeur       = meta.get('editeur', '')
            resume        = ''
            date_edition  = _ts_to_iso(meta.get('date_edition_ts', ''))
            fichier_rel   = ''

        # Le PDF de l'attachment rattaché prime sur celui éventuellement trouvé dans le HTML
        attachment = attachments_by_parent.get(post_id)
        if attachment:
            attached_file = meta_map.get(attachment['ID'], {}).get('_wp_attached_file', '')
            if attached_file:
                fichier_rel = attached_file

        results.append({
            'wp_post_id': post_id,
            'wp_source': 'cda-omvs',
            'post_title': post.get('post_title', ''),
            'post_date': str(post.get('post_date', ''))[:10],
            'post_status': post.get('post_status', 'publish'),
            'post_type': 'post',
            'meta': {
                'doc_type': 'document',
                'langue': 'fr',
                'auteurs': [a.strip() for a in re.split(r'[;,]', auteur) if a.strip()],
                'mots_cles': mots_cles,
                'categories': categories,
                'resume': resume,
                'collection': _map_collection(categories),
                'fichier_url': _resolve_file_url(fichier_rel),
                'acces_chatbot': 'public',
                'num_accession': num_accession,
                'localisation': localisation,
                'editeur': editeur,
                'ville_edition': ville_edition,
                'date_edition': date_edition,
                'collation': collation,
                'isbn': isbn,
                'pays_associes': pays,
            },
        })

    if progress_cb:
        progress_cb('extract', 'progress', f"[cda] {len(results)} fiches extraites", len(results), len(results))

    legacy_count = sum(1 for p in posts.values() if 'localisation' not in meta_map.get(p['ID'], {}))
    logger.success(
        f"[cda] {len(results)} fiches prêtes ({legacy_count} en mode legacy HTML, "
        f"{len(results) - legacy_count} en champs WPCF structurés)"
    )
    return results
