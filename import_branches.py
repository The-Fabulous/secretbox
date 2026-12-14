"""Load branches into the database: python import_branches.py branches.json [--overwrite].

The file is a JSON list of {id, shop, city, address, lat, lon}.
Without --overwrite, branches already in the database are left untouched.
"""
import argparse
import json
import sys
from pathlib import Path

from backend.branches import load_branches
from backend.database import init_db

parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("file", type=Path)
parser.add_argument("--overwrite", action="store_true", help="replace existing branches with the same id")
args = parser.parse_args()

init_db()
try:
    count = load_branches(json.loads(args.file.read_text(encoding="utf-8")), overwrite=args.overwrite)
except (OSError, ValueError, TypeError) as error:
    sys.exit(f"Ошибка: {error}")
print(f"Обработано филиалов: {count}")
