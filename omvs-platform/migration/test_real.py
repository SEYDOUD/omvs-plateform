import sys
sys.path.insert(0, '/app')
from sql_gz_reader import iter_insert_rows, detect_table_prefix, detect_table_columns

path = '/app/data/1781632310646_backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz'
prefix = detect_table_prefix(path)
print('PREFIX:', prefix)

cols = detect_table_columns(path, f'{prefix}posts')
print('POSTS COLUMNS:', cols)
print('NB COLS:', len(cols))

rows = list(iter_insert_rows(path, f'{prefix}posts'))
print('TOTAL POSTS ROWS:', len(rows))

from collections import Counter
type_counts = Counter(r.get('post_type') for r in rows)
status_counts = Counter(r.get('post_status') for r in rows)
print('BY TYPE:', type_counts)
print('BY STATUS (top5):', status_counts.most_common(5))

# Afficher un post dflip publish
dflip_posts = [r for r in rows if r.get('post_type') == 'dflip' and r.get('post_status') == 'publish']
print('DFLIP PUBLISH COUNT:', len(dflip_posts))
if dflip_posts:
    print('SAMPLE:', {k: v for k, v in dflip_posts[0].items() if k in ('ID','post_title','post_type','post_status','post_date')})
