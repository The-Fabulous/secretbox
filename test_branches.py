"""Branch table and GeoJSON checks: python -m unittest test_branches -v."""
import json
import os
import tempfile
import unittest

_temp = tempfile.TemporaryDirectory()
os.environ["SECRETBOX_DB_FILE"] = os.path.join(_temp.name, "test.db")

from backend import branches  # noqa: E402  (после подмены пути к базе)
from backend.config import BRANCHES_SEED  # noqa: E402
from backend.database import init_db  # noqa: E402


class BranchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.addClassCleanup(_temp.cleanup)
        init_db()
        cls.seed = json.loads(BRANCHES_SEED.read_text(encoding="utf-8"))

    def test_startup_seeds_every_branch_once(self):
        init_db()
        self.assertEqual(len(branches.read_branches()), len(self.seed))

    def test_geojson_uses_lon_lat_order(self):
        collection = branches.to_geojson(branches.read_branches("astana"))
        feature = next(item for item in collection["features"] if item["id"] == "zebra-dostyk-8")
        self.assertEqual(feature["geometry"]["coordinates"], [71.42016, 51.12699])
        self.assertEqual(feature["properties"]["shop"], "Zebra")

    def test_edits_survive_restart_but_overwrite_replaces(self):
        row = next(item for item in self.seed if item["id"] == "ayu-abay-8a")
        branches.load_branches([{**row, "address": "правка в базе"}], overwrite=True)
        init_db()
        self.assertEqual(next(b for b in branches.read_branches() if b["id"] == row["id"])["address"], "правка в базе")
        branches.load_branches([row], overwrite=True)

    def test_city_filter(self):
        self.assertEqual(branches.read_branches("nowhere"), [])

    def test_invalid_rows_are_rejected(self):
        good = self.seed[0]
        for bad in ({**good, "id": "Bad Id"}, {**good, "lat": 123}, {**good, "address": ""}):
            with self.assertRaises(ValueError):
                branches.validate_branch(bad)


if __name__ == "__main__":
    unittest.main()
