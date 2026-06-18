import sys, gzip, re
sys.path.insert(0, '/app')
import sql_gz_reader as m

path = '/app/data/1781632310646_backup_2026-06-16-1205_COLLECTIONS_DIGITALES_4bc9672566c8-db.gz'
table_suffix = '215O6lzgB_posts'
create_marker = f"`{table_suffix}`"

capturing_create = False
detected = []
capturing_insert = False
first_insert_seen = False

with gzip.open(path, 'rt', encoding='utf-8', errors='replace') as f:
    for i, line in enumerate(f):
        if not detected and not capturing_insert:
            if not capturing_create:
                if 'CREATE TABLE' in line and create_marker in line:
                    capturing_create = True
                    print(f"line {i}: START CREATE CAPTURE")
                continue
            else:
                if m._STOP_RE.match(line):
                    capturing_create = False
                    print(f"line {i}: STOP, detected={len(detected)} cols")
                else:
                    mm = m._COL_LINE_RE.match(line)
                    if mm:
                        detected.append(mm.group(1))
                continue

        if not capturing_insert:
            if 'INSERT INTO' not in line or table_suffix not in line:
                continue
            tbl_m = m._TABLE_RE.search(line)
            if not tbl_m or not tbl_m.group(1).endswith(table_suffix):
                continue
            if not first_insert_seen:
                print(f"line {i}: FIRST INSERT FOUND, detected so far={len(detected)}")
                first_insert_seen = True
            capturing_insert = True
            insert_buffer = [line.rstrip('\r\n')]
        else:
            insert_buffer.append(line.rstrip('\r\n'))

        if line.rstrip().endswith(';'):
            print(f"line {i}: STATEMENT END, buffer lines={len(insert_buffer)}")
            capturing_insert = False
            break  # juste le premier statement complet

print("DONE. detected len:", len(detected))
