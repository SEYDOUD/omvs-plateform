import gzip
path = '/app/data/1781632310646_backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz'
with gzip.open(path, 'rt', encoding='utf-8', errors='replace') as f:
    for i, line in enumerate(f):
        if 28713 <= i <= 28748:
            print(f"{i}: {line!r}")
        if i > 28748:
            break
