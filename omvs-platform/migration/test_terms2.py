import sys
sys.path.insert(0, '/app')
from sql_gz_reader import iter_insert_rows, detect_table_prefix

path = '/app/data/1781632310646_backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz'
prefix = detect_table_prefix(path)

tt = list(iter_insert_rows(path, f'{prefix}term_taxonomy'))
terms = list(iter_insert_rows(path, f'{prefix}terms'))
term_names = {t['term_id']: t['name'] for t in terms}

tt15 = [t for t in tt if t['term_taxonomy_id'] == 15]
print('TT id=15:', tt15)
if tt15:
    print('Term name:', term_names.get(tt15[0]['term_id']))

from collections import Counter
print('Taxonomies used:', Counter(t['taxonomy'] for t in tt))
