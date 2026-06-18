import sys
sys.path.insert(0, '/app')
from sql_gz_reader import iter_insert_rows, detect_table_prefix

path = '/app/data/1781632310646_backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz'
prefix = detect_table_prefix(path)

terms = list(iter_insert_rows(path, f'{prefix}terms'))
print('TERMS:', len(terms))
print('SAMPLE:', terms[:3])

tt = list(iter_insert_rows(path, f'{prefix}term_taxonomy'))
print('TERM_TAXONOMY:', len(tt))
print('SAMPLE:', tt[:3])

tr = list(iter_insert_rows(path, f'{prefix}term_relationships'))
print('TERM_RELATIONSHIPS:', len(tr))
print('SAMPLE:', tr[:3])

# Vérifier le post 1202 (le discours)
matching = [r for r in tr if r.get('object_id') == 1202]
print('RELATIONS FOR POST 1202:', matching)
