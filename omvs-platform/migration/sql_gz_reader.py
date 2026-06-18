"""
Lecteur de dumps SQL WordPress compressés (.gz) — mysqldump / UpdraftPlus.

Pas de dépendance externe (pas besoin de MySQL ni d'une lib de parsing SQL) :
on extrait directement les lignes `INSERT INTO` en streaming, table par
table, pour limiter l'empreinte mémoire sur les gros dumps (le backup CDA
fait ~310 Mo une fois décompressé).

Deux particularités constatées sur les vrais dumps OMVS (UpdraftPlus) :
  1. Pas de liste de colonnes dans les INSERT (`INSERT INTO \`t\` VALUES (...)`,
     pas `INSERT INTO \`t\` (\`a\`,\`b\`) VALUES (...)`) → l'ordre des colonnes
     doit être déduit du bloc `CREATE TABLE` qui précède dans le même dump.
  2. Un INSERT multi-lignes : une ligne par tuple de valeurs, le tout ne se
     terminant par `;` que sur la dernière ligne → il faut recoller les
     lignes d'un même INSERT avant de le parser.
"""
import gzip
import re
from loguru import logger

_TABLE_RE = re.compile(r"INSERT INTO `([^`]+)`")
_INSERT_RE_WITH_COLS = re.compile(
    r"INSERT INTO `(?P<table>[^`]+)`\s*\((?P<cols>[^)]+)\)\s*VALUES\s*(?P<values>.+);\s*$"
)
_INSERT_RE_NO_COLS = re.compile(
    r"INSERT INTO `(?P<table>[^`]+)`\s*VALUES\s*(?P<values>.+);\s*$"
)
_COL_LINE_RE = re.compile(r"^\s*`([^`]+)`\s")
_STOP_RE = re.compile(r"^\s*(PRIMARY KEY|UNIQUE KEY|KEY\s|CONSTRAINT|\))", re.IGNORECASE)


def _split_top_level(s: str, sep: str = ',') -> list[str]:
    """Découpe `s` sur `sep` au niveau racine, en ignorant guillemets/parenthèses imbriqués."""
    parts = []
    depth = 0
    in_str = False
    quote_char = ''
    buf = []
    i, n = 0, len(s)
    while i < n:
        c = s[i]
        if in_str:
            if c == '\\' and i + 1 < n:
                buf.append(c); buf.append(s[i + 1])
                i += 2
                continue
            if c == quote_char:
                in_str = False
            buf.append(c)
        else:
            if c in ("'", '"'):
                in_str = True
                quote_char = c
                buf.append(c)
            elif c == '(':
                depth += 1
                buf.append(c)
            elif c == ')':
                depth -= 1
                buf.append(c)
            elif c == sep and depth == 0:
                parts.append(''.join(buf))
                buf = []
            else:
                buf.append(c)
        i += 1
    if buf:
        parts.append(''.join(buf))
    return parts


def _split_top_level_tuples(values_block: str) -> list[str]:
    """Découpe `(a,b),(c,d)` → ['(a,b)', '(c,d)'] en respectant guillemets/parenthèses."""
    tuples = []
    depth = 0
    in_str = False
    quote_char = ''
    start = None
    i, n = 0, len(values_block)
    while i < n:
        c = values_block[i]
        if in_str:
            if c == '\\' and i + 1 < n:
                i += 2
                continue
            if c == quote_char:
                in_str = False
        else:
            if c in ("'", '"'):
                in_str = True
                quote_char = c
            elif c == '(':
                if depth == 0:
                    start = i
                depth += 1
            elif c == ')':
                depth -= 1
                if depth == 0 and start is not None:
                    tuples.append(values_block[start:i + 1])
                    start = None
        i += 1
    return tuples


def _unescape_sql_string(raw: str) -> str:
    s = raw
    if len(s) >= 2 and s[0] == s[-1] and s[0] in ("'", '"'):
        s = s[1:-1]
    s = (s.replace('\\\\', '\x00ESC\x00')
           .replace("\\'", "'").replace('\\"', '"')
           .replace('\\n', '\n').replace('\\r', '\r').replace('\\0', '')
           .replace('\x00ESC\x00', '\\'))
    return s


def _parse_value(raw: str):
    s = raw.strip()
    if s.upper() == 'NULL':
        return None
    if len(s) >= 2 and s[0] in ("'", '"') and s[-1] == s[0]:
        return _unescape_sql_string(s)
    try:
        return int(s)
    except ValueError:
        pass
    try:
        return float(s)
    except ValueError:
        return _unescape_sql_string(s)


def _parse_tuple(tuple_str: str) -> list:
    inner = tuple_str.strip()
    if inner.startswith('(') and inner.endswith(')'):
        inner = inner[1:-1]
    return [_parse_value(v) for v in _split_top_level(inner, ',')]


def detect_table_columns(gz_path: str, full_table_name: str) -> list[str]:
    """
    Extrait l'ordre des colonnes depuis le bloc `CREATE TABLE` du dump
    (nécessaire car les INSERT mysqldump/UpdraftPlus n'incluent pas la
    liste de colonnes). Retourne [] si la table n'a pas son CREATE TABLE
    dans ce fichier (cas des dumps splittés sur plusieurs .gz).
    """
    columns: list[str] = []
    capturing = False
    marker = f"`{full_table_name}`"
    with gzip.open(gz_path, 'rt', encoding='utf-8', errors='replace') as f:
        for line in f:
            if not capturing:
                if 'CREATE TABLE' in line and marker in line:
                    capturing = True
                continue
            if _STOP_RE.match(line):
                break
            m = _COL_LINE_RE.match(line)
            if m:
                columns.append(m.group(1))
    return columns


def get_table_columns(gz_paths, full_table_name: str) -> list[str]:
    """
    Comme `detect_table_columns`, mais cherche dans plusieurs fichiers —
    utile pour les backups splittés où seul le premier fichier contient
    le `CREATE TABLE` (les fichiers suivants n'ont que des INSERT).
    """
    if isinstance(gz_paths, str):
        gz_paths = [gz_paths]
    for path in gz_paths:
        cols = detect_table_columns(path, full_table_name)
        if cols:
            return cols
    return []


def iter_insert_rows(gz_path: str, table_suffix: str, columns: list[str] | None = None):
    """
    Génère les lignes (dict colonne → valeur) de toutes les instructions
    `INSERT INTO` dont la table se termine par `table_suffix` (en pratique :
    le nom complet préfixe+table, ex. '215O6lzgB_posts').

    Gère :
      - les INSERT avec liste de colonnes explicite (rare) ;
      - les INSERT sans liste de colonnes (cas réel des dumps OMVS) — dans
        ce cas l'ordre est pris dans `columns` si fourni, sinon auto-détecté
        depuis le bloc CREATE TABLE de ce même fichier ;
      - les INSERT répartis sur plusieurs lignes physiques (une ligne par
        tuple, le `;` final n'arrivant que sur la dernière ligne).
    """
    fallback_columns = columns
    auto_detect = columns is None
    detected: list[str] = []
    capturing_create = False
    create_done = False  # True une fois le bloc CREATE TABLE entièrement parcouru (ou abandonné)
    create_marker = f"`{table_suffix}`"

    insert_buffer: list[str] = []
    capturing_insert = False

    count = 0
    skipped_no_columns = 0

    def _process_statement(stmt: str) -> list[dict]:
        nonlocal count, skipped_no_columns
        m = _INSERT_RE_WITH_COLS.search(stmt)
        if m and m.group('table').endswith(table_suffix):
            cols = [c.strip(' `') for c in m.group('cols').split(',')]
            values_block = m.group('values')
        else:
            m = _INSERT_RE_NO_COLS.search(stmt)
            if not m or not m.group('table').endswith(table_suffix):
                return []
            cols = detected or fallback_columns or []
            if not cols:
                skipped_no_columns += 1
                return []
            values_block = m.group('values')

        rows = []
        for t in _split_top_level_tuples(values_block):
            values = _parse_tuple(t)
            if len(values) != len(cols):
                continue
            rows.append(dict(zip(cols, values)))
        count += len(rows)
        return rows

    with gzip.open(gz_path, 'rt', encoding='utf-8', errors='replace') as f:
        for line in f:
            # ── Capture des colonnes via CREATE TABLE (auto-détection) ──
            if auto_detect and not create_done and not capturing_insert:
                if not capturing_create:
                    if 'CREATE TABLE' in line and create_marker in line:
                        capturing_create = True
                    continue
                else:
                    if _STOP_RE.match(line):
                        capturing_create = False
                        create_done = True
                    else:
                        m = _COL_LINE_RE.match(line)
                        if m:
                            detected.append(m.group(1))
                    continue

            # ── Capture (éventuellement multi-lignes) d'un INSERT ──────
            if not capturing_insert:
                if 'INSERT INTO' not in line or table_suffix not in line:
                    continue
                tbl_m = _TABLE_RE.search(line)
                if not tbl_m or not tbl_m.group(1).endswith(table_suffix):
                    continue
                capturing_insert = True
                insert_buffer = [line.rstrip('\r\n')]
            else:
                insert_buffer.append(line.rstrip('\r\n'))

            if line.rstrip().endswith(';'):
                full_stmt = ''.join(insert_buffer)
                rows = _process_statement(full_stmt)
                capturing_insert = False
                insert_buffer = []
                for row in rows:
                    yield row

    if skipped_no_columns:
        logger.warning(
            f"[{gz_path}] {skipped_no_columns} INSERT ignoré(s) pour *{table_suffix} "
            f"(colonnes inconnues — CREATE TABLE absent de ce fichier)"
        )
    logger.debug(f"[{gz_path}] {count} lignes lues pour *{table_suffix}")


def detect_table_prefix(gz_path: str, marker_suffix: str = '_posts') -> str:
    """Détecte le préfixe de table WordPress (ex: '215O6lzgB_', underscore inclus) en scannant le dump."""
    pattern = re.compile(r"INSERT INTO `(\w+)" + re.escape(marker_suffix) + r"`")
    with gzip.open(gz_path, 'rt', encoding='utf-8', errors='replace') as f:
        for line in f:
            m = pattern.search(line)
            if m:
                return m.group(1) + '_'
    return ''
