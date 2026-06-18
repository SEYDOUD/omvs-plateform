import sys
sys.path.insert(0, '/app')
from parsers import collections_parser

path = '/app/data/1781632310646_backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz'
results = collections_parser.parse(path)
print('TOTAL DOCS:', len(results))

from collections import Counter
print('BY doc_type:', Counter(r['meta']['doc_type'] for r in results))
print('BY collection:', Counter(r['meta']['collection'] for r in results))

# Vérifier qu'on a bien des fichiers PDF résolus
with_pdf = [r for r in results if r['meta']['fichier_url']]
print('AVEC PDF URL:', len(with_pdf))
if with_pdf:
    print('SAMPLE:', with_pdf[0]['post_title'], '->', with_pdf[0]['meta']['fichier_url'])
    print('SAMPLE categories:', with_pdf[0]['meta']['categories'])
