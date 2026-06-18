import sys
sys.path.insert(0, '/app')
from sql_gz_reader import iter_insert_rows, detect_table_prefix, detect_table_columns

path = '/app/data/1781632310646_backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz'
prefix = detect_table_prefix(path)
cols = detect_table_columns(path, f'{prefix}posts')
print('Standalone cols found:', len(cols))

# Test avec colonnes explicites (bypass auto-detect)
rows = list(iter_insert_rows(path, f'{prefix}posts', columns=cols))
print('ROWS WITH EXPLICIT COLS:', len(rows))

# Test sans colonnes (auto-detect inline)
rows2 = list(iter_insert_rows(path, f'{prefix}posts'))
print('ROWS WITH AUTO-DETECT:', len(rows2))
