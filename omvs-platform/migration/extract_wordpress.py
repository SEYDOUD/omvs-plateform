"""
Extraction WordPress → JSON

Quatre modes, dans cet ordre de priorité :
  1. Dumps .gz uploadés depuis l'interface admin (stockés dans Redis par
     l'API — voir admin/migration/upload-dump). C'est le mode normal tant
     que les accès MySQL ne sont pas disponibles.
  2. Dumps SQL .gz via variables d'env (WP_COLLECTIONS_DUMP_PATH /
     WP_CDA_DUMP_PATH) — utile pour un lancement manuel hors interface.
  3. Connexion MySQL réelle (WP_CDA_DB_HOST / WP_COL_DB_HOST) — dès que les
     accès sont disponibles.
  4. Données fictives (mock_data.py) — fallback pour développer sans rien.

Dans tous les cas, voir parsers/collections_parser.py et parsers/cda_parser.py
(deux structures de site WordPress totalement différentes).
"""
import os
import json
from loguru import logger
from mock_data import generate_mock_wp_posts

# Nombre de docs fictifs pour les tests (remplacer par 13550 en prod)
MOCK_TOTAL = int(os.getenv('MOCK_TOTAL', '100'))


def _get_redis_dump_paths() -> tuple[str, str]:
    """
    Lit les chemins de dumps uploadés depuis l'interface admin (clés Redis
    posées par MigrationController.uploadDump). Retourne ('', '') si Redis
    est inaccessible ou si rien n'a été uploadé.
    """
    try:
        import redis as redis_lib
        r = redis_lib.Redis(
            host=os.getenv('REDIS_HOST', 'redis'),
            port=int(os.getenv('REDIS_PORT', '6379')),
            password=os.getenv('REDIS_PASSWORD', ''),
            decode_responses=True,
            socket_connect_timeout=3,
        )
        col_path = r.get('migration:dump_collections_path') or ''
        cda_paths = r.get('migration:dump_cda_paths') or ''
        r.close()
        return col_path, cda_paths
    except Exception as e:
        logger.debug(f"Lecture Redis des dumps uploadés impossible : {e}")
        return '', ''


def _extract_from_dumps(col_dump: str, cda_dump: str, progress_cb=None) -> list[dict]:
    """Extrait à partir des dumps SQL .gz (mode actuel, en attendant les accès MySQL)."""
    from parsers import collections_parser, cda_parser

    all_posts = []

    if col_dump:
        logger.info(f"Lecture du dump Collections Digitales : {col_dump}")
        if progress_cb:
            progress_cb('extract', 'progress', "Lecture du dump Collections Digitales (.gz)...", 0, 2)
        all_posts.extend(collections_parser.parse(col_dump, progress_cb))
    else:
        logger.warning("WP_COLLECTIONS_DUMP_PATH non défini → Collections Digitales ignoré")

    if cda_dump:
        logger.info(f"Lecture du/des dump(s) CDA-OMVS : {cda_dump}")
        if progress_cb:
            progress_cb('extract', 'progress', "Lecture du/des dump(s) CDA-OMVS (.gz)...", 1, 2)
        all_posts.extend(cda_parser.parse(cda_dump, progress_cb))
    else:
        logger.warning("WP_CDA_DUMP_PATH non défini → CDA-OMVS ignoré")

    if progress_cb:
        progress_cb('extract', 'done', f"{len(all_posts)} posts extraits des dumps SQL", len(all_posts), len(all_posts))

    logger.success(f"[dumps .gz] Extraction terminée : {len(all_posts)} posts (Collections + CDA)")
    return all_posts


def _try_mysql_connection(host, port, user, password, database):
    try:
        import mysql.connector
        conn = mysql.connector.connect(
            host=host, port=int(port), user=user,
            password=password, database=database,
            connection_timeout=5,
        )
        conn.close()
        return True
    except Exception as e:
        logger.warning(f"MySQL non disponible ({host}/{database}) : {e}")
        return False


def _extract_from_mysql(host, port, user, password, database, source_label: str) -> list[dict]:
    """
    Extrait posts + postmeta + terms depuis une base WordPress.
    À adapter selon la structure exacte de la base OMVS.
    """
    import mysql.connector
    conn = mysql.connector.connect(
        host=host, port=int(port), user=user,
        password=password, database=database,
    )
    cursor = conn.cursor(dictionary=True)

    # Posts publiés
    cursor.execute("""
        SELECT ID, post_title, post_date, post_status, post_type, guid
        FROM wp_posts
        WHERE post_status = 'publish'
          AND post_type IN ('post', 'document', 'attachment', 'page')
        ORDER BY ID
    """)
    posts = cursor.fetchall()
    logger.info(f"[{source_label}] {len(posts)} posts extraits")

    posts_by_id = {p['ID']: p for p in posts}

    # Postmeta pour tous ces posts
    if posts:
        ids_str = ','.join(str(p['ID']) for p in posts)
        cursor.execute(f"""
            SELECT post_id, meta_key, meta_value
            FROM wp_postmeta
            WHERE post_id IN ({ids_str})
        """)
        metas = cursor.fetchall()
        meta_map: dict[int, dict] = {}
        for m in metas:
            meta_map.setdefault(m['post_id'], {})[m['meta_key']] = m['meta_value']

        for p in posts:
            p['meta_raw'] = meta_map.get(p['ID'], {})

    # Terms (catégories / mots-clés)
    cursor.execute("""
        SELECT p.ID, GROUP_CONCAT(t.name SEPARATOR '|') AS terms
        FROM wp_posts p
        JOIN wp_term_relationships tr ON tr.object_id = p.ID
        JOIN wp_term_taxonomy tt ON tt.term_taxonomy_id = tr.term_taxonomy_id
        JOIN wp_terms t ON t.term_id = tt.term_id
        WHERE p.post_status = 'publish'
        GROUP BY p.ID
    """)
    for row in cursor.fetchall():
        if row['ID'] in posts_by_id:
            posts_by_id[row['ID']]['terms'] = row['terms'].split('|') if row['terms'] else []

    cursor.close()
    conn.close()

    # Normaliser au même format que les données fictives
    result = []
    for p in posts:
        meta = p.get('meta_raw', {})
        result.append({
            'wp_post_id': p['ID'],
            'wp_source': source_label,
            'post_title': p['post_title'],
            'post_date': str(p['post_date'])[:10],
            'post_status': p['post_status'],
            'post_type': p['post_type'],
            'meta': {
                'doc_type': meta.get('_doc_type', meta.get('type', 'document')),
                'langue': meta.get('_langue', meta.get('langue', 'fr')),
                'auteurs': [a.strip() for a in meta.get('_auteurs', '').split(',') if a.strip()],
                'mots_cles': p.get('terms', []) or [k.strip() for k in meta.get('_mots_cles', '').split(',') if k.strip()],
                'resume': meta.get('_resume', meta.get('description', '')),
                'collection': meta.get('_collection', source_label),
                'fichier_url': meta.get('_fichier_url', meta.get('_wp_attached_file', '')),
                'acces_chatbot': meta.get('_acces_chatbot', 'public'),
            },
        })
    return result


def extract(progress_cb=None) -> list[dict]:
    """
    Point d'entrée principal.
    Retourne la liste brute de tous les posts extraits (CDA + Collections).
    """
    # 1. Dumps uploadés depuis l'interface admin (priorité — c'est le mode normal)
    col_dump, cda_dump = _get_redis_dump_paths()
    if col_dump or cda_dump:
        logger.info("Mode dump SQL (.gz) détecté via l'upload admin (Redis)")
        return _extract_from_dumps(col_dump, cda_dump, progress_cb)

    # 2. Dumps configurés manuellement via .env (utile en CLI direct)
    col_dump = os.getenv('WP_COLLECTIONS_DUMP_PATH', '').strip()
    cda_dump = os.getenv('WP_CDA_DUMP_PATH', '').strip()

    if col_dump or cda_dump:
        logger.info("Mode dump SQL (.gz) détecté via WP_COLLECTIONS_DUMP_PATH / WP_CDA_DUMP_PATH")
        return _extract_from_dumps(col_dump, cda_dump, progress_cb)

    use_mock = False

    cda_host = os.getenv('WP_CDA_DB_HOST', '')
    col_host = os.getenv('WP_COL_DB_HOST', '')

    # Vérifier si les credentials MySQL sont définis
    if not cda_host or not col_host:
        logger.warning("Variables WP_*_DB_HOST non définies → mode données fictives")
        use_mock = True

    if not use_mock:
        # Tester la connexion CDA
        if not _try_mysql_connection(
            cda_host,
            os.getenv('WP_CDA_DB_PORT', '3306'),
            os.getenv('WP_CDA_DB_USER', 'root'),
            os.getenv('WP_CDA_DB_PASSWORD', ''),
            os.getenv('WP_CDA_DB_NAME', 'wordpress_cda'),
        ):
            use_mock = True

    if use_mock:
        logger.info(f"[MOCK] Génération de {MOCK_TOTAL} documents fictifs OMVS")
        if progress_cb:
            progress_cb('extract', 'start', f"Mode fictif : génération de {MOCK_TOTAL} documents", 0, MOCK_TOTAL)
        posts = generate_mock_wp_posts(MOCK_TOTAL)
        if progress_cb:
            progress_cb('extract', 'done', f"{len(posts)} documents extraits (fictifs)", len(posts), len(posts))
        return posts

    # ── Extraction MySQL réelle ──────────────────────────────────────────
    all_posts = []

    logger.info("Extraction base CDA (Resoludoc)...")
    if progress_cb:
        progress_cb('extract', 'progress', "Extraction MySQL base CDA...", 0, 2)
    cda_posts = _extract_from_mysql(
        cda_host,
        os.getenv('WP_CDA_DB_PORT', '3306'),
        os.getenv('WP_CDA_DB_USER', 'root'),
        os.getenv('WP_CDA_DB_PASSWORD', ''),
        os.getenv('WP_CDA_DB_NAME', 'wordpress_cda'),
        'cda',
    )
    all_posts.extend(cda_posts)

    logger.info("Extraction base Collections Digitales...")
    if progress_cb:
        progress_cb('extract', 'progress', "Extraction MySQL base Collections Digitales...", 1, 2)
    col_posts = _extract_from_mysql(
        col_host,
        os.getenv('WP_COL_DB_PORT', '3306'),
        os.getenv('WP_COL_DB_USER', 'root'),
        os.getenv('WP_COL_DB_PASSWORD', ''),
        os.getenv('WP_COL_DB_NAME', 'wordpress_collections'),
        'collections',
    )
    all_posts.extend(col_posts)

    if progress_cb:
        progress_cb('extract', 'done', f"{len(all_posts)} posts extraits (MySQL)", len(all_posts), len(all_posts))

    logger.success(f"Extraction terminée : {len(all_posts)} posts au total")
    return all_posts
