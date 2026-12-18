"""Load branches into the database: python import_branches.py branches.json [--overwrite].

The file is a JSON list of {shop, city, address, lat, lon}; id and coordinates are optional.
Missing coordinates are found from the address through OpenStreetMap Nominatim,
the id is generated from the shop and address, and duplicates are skipped.
Without --overwrite, branches already in the database are left untouched.
"""
import argparse
import json
import sys
from pathlib import Path

from backend.branches import DuplicateBranch, create_branch
from backend.database import init_db

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("file", type=Path)
parser.add_argument("--overwrite", action="store_true", help="replace existing branches with the same id")
args = parser.parse_args()

init_db()
try:
    rows = json.loads(args.file.read_text(encoding="utf-8"))
    if not isinstance(rows, list):
        raise ValueError("ожидается JSON-список филиалов")
except (OSError, ValueError) as error:
    sys.exit(f"Ошибка: {error}")

added, skipped, failed = 0, 0, 0
for index, row in enumerate(rows, start=1):
    label = row.get("address", f"строка {index}") if isinstance(row, dict) else f"строка {index}"
    if not isinstance(row, dict):
        print(f"Пропуск [{index}] {label}: ожидается объект", file=sys.stderr)
        failed += 1
        continue
    try:
        branch = create_branch(row, overwrite=args.overwrite)
    except DuplicateBranch as error:
        print(f"Пропуск [{index}] {label}: {error}")
        skipped += 1
    except ValueError as error:
        print(f"Ошибка [{index}] {label}: {error}", file=sys.stderr)
        failed += 1
    else:
        print(f"Добавлен {branch['id']}: {branch['shop']}, {branch['address']} -> {branch['lat']}, {branch['lon']}")
        added += 1

print(f"Добавлено: {added}, пропущено дублей: {skipped}, ошибок: {failed}")
if failed:
    sys.exit(1)
