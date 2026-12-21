"""Branch table and GeoJSON checks: python -m unittest test_branches -v."""
import json
import os
import tempfile
import unittest

_temp = tempfile.TemporaryDirectory()
os.environ["SECRETBOX_DB_FILE"] = os.path.join(_temp.name, "test.db")

from fastapi import HTTPException  # noqa: E402

from backend import branches  # noqa: E402  (после подмены пути к базе)
from backend.auth import verify_token  # noqa: E402
from backend.config import BRANCHES_SEED  # noqa: E402
from backend.database import init_db  # noqa: E402
from backend.schemas import BranchCreate  # noqa: E402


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

    def test_branch_hours_survive_restart_and_are_public(self):
        row = self.seed[0]
        self.addCleanup(branches.load_branches, [row], overwrite=True)
        branches.load_branches([{**row, "hours": "09:30-22:15"}], overwrite=True)
        init_db()
        saved = next(b for b in branches.read_branches() if b["id"] == row["id"])
        self.assertEqual(branches.to_geojson([saved])["features"][0]["properties"]["hours"], "09:30–22:15")
        self.assertNotIn("hours", branches.to_geojson([row])["features"][0]["properties"])
        with self.assertRaises(ValueError):
            branches.validate_branch({**row, "hours": "10:00–10:00"})

    def test_city_filter(self):
        self.assertEqual(branches.read_branches("nowhere"), [])

    def test_invalid_rows_are_rejected(self):
        good = self.seed[0]
        for bad in ({**good, "id": "Bad Id"}, {**good, "lat": 123}, {**good, "address": ""}):
            with self.assertRaises(ValueError):
                branches.validate_branch(bad)

    def _delete_branch(self, branch_id):
        with branches.connect_db() as conn:
            with conn:
                conn.execute("DELETE FROM branches WHERE id = ?", (branch_id,))

    def test_create_branch_uses_geocoder_and_skips_duplicate(self):
        created = []
        calls = []

        def geocoder(address, city):
            calls.append((address, city))
            return {"lat": 51.12, "lon": 71.42}

        try:
            branch = branches.create_branch(
                {"shop": "Ayu", "address": "ул. Тестовая, 77"}, geocoder=geocoder
            )
            created.append(branch["id"])
            self.assertEqual(branch["id"], "ayu-testovaya-77")
            self.assertEqual((branch["lat"], branch["lon"]), (51.12, 71.42))
            self.assertEqual(calls, [("ул. Тестовая, 77", "astana")])

            with self.assertRaises(branches.DuplicateBranch):
                branches.create_branch(
                    {"shop": "Ayu", "address": "ул. Тестовая, 77"}, geocoder=geocoder
                )
            with self.assertRaises(branches.DuplicateBranch):
                branches.create_branch(
                    {"shop": "Ayu", "address": "другая запись, 1", "lat": 51.1202, "lon": 71.4202}
                )
            with self.assertRaises(ValueError):
                branches.create_branch(
                    {"shop": "Нет такой", "address": "ул. Тестовая, 77", "lat": 51.12, "lon": 71.42}
                )
            with self.assertRaises(ValueError):
                branches.create_branch({"shop": "Ayu", "address": "ул. Алматы, 1", "lat": 43.24, "lon": 76.89})
        finally:
            for branch_id in created:
                self._delete_branch(branch_id)

    def test_api_add_branch_requires_login_and_rejects_duplicate(self):
        with self.assertRaises(HTTPException) as ctx:
            verify_token(None)
        self.assertEqual(ctx.exception.status_code, 401)

        payload = {"shop": "Ayu", "address": "ул. Тестовая, 79", "lat": 51.13, "lon": 71.43}
        feature = branches.add_branch(BranchCreate(**payload), username="tester")
        branch_id = feature["id"]
        try:
            self.assertEqual(feature["geometry"], {"type": "Point", "coordinates": [71.43, 51.13]})
            self.assertEqual(feature["properties"]["shop"], "Ayu")
            with self.assertRaises(HTTPException) as ctx:
                branches.add_branch(BranchCreate(**payload), username="tester")
            self.assertEqual(ctx.exception.status_code, 400)
            self.assertIn("уже есть", ctx.exception.detail)
        finally:
            self._delete_branch(branch_id)
            with branches.connect_db() as conn:
                with conn:
                    conn.execute("DELETE FROM users WHERE username = ?", ("map_branch_tester",))


if __name__ == "__main__":
    unittest.main()
