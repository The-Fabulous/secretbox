"""Address geocoding checks without network: python -m unittest test_geocoding -v."""
import unittest
from urllib.parse import parse_qs, urlparse

from backend import geocoding


def fake_fetcher(results, requests_seen=None):
    def fetch(params):
        if requests_seen is not None:
            requests_seen.append(params)
        return results
    return fetch


def nominatim_result(lat, lon, house=None, road="", place_type="house", name=""):
    address = {"road": road, "city": "Астана"} if road else {"city": "Астана"}
    if house:
        address["house_number"] = house
    return {"lat": lat, "lon": lon, "type": place_type, "address": address, "display_name": name}


class GeocodingTests(unittest.TestCase):
    def test_query_expands_abbreviations_and_strips_plus_code(self):
        seen = []
        geocoding.geocode_address(
            "пр. Туран, 37А (2 этаж) 5C63+C24",
            fetcher=fake_fetcher([nominatim_result(51.1312761, 71.4069621, "37а", "проспект Туран")], seen),
        )
        query = seen[0]["q"]
        self.assertIn("проспект Туран", query)
        self.assertNotIn("5C63", query)
        self.assertNotIn("этаж", query)
        self.assertEqual(seen[0]["bounded"], 1)

    def test_prefers_matching_house_and_street(self):
        results = [
            nominatim_result(51.1300, 71.4000, "37", "проспект Туран"),
            nominatim_result(51.1312761, 71.4069621, "37а", "проспект Туран"),
            nominatim_result(51.1500, 71.4500, "37а", "улица Другая"),
        ]
        found = geocoding.geocode_address("пр. Туран, 37А", fetcher=fake_fetcher(results))
        self.assertEqual((found["lat"], found["lon"]), (51.1312761, 71.4069621))

    def test_rejects_wrong_house_instead_of_guessing(self):
        results = [nominatim_result(51.1300, 71.4000, "13", "проспект Кабанбай Батыра")]
        with self.assertRaises(geocoding.GeocodeError) as ctx:
            geocoding.geocode_address("пр. Кабанбай Батыра, 37", fetcher=fake_fetcher(results))
        self.assertIn("13", str(ctx.exception))

    def test_house_without_slash_matches_building_slash_one(self):
        results = [nominatim_result(51.1293831, 71.3630359, "6/1", "улица Азильхана Нуршайыкова")]
        found = geocoding.geocode_address("ул. Нуршаихова, 6", fetcher=fake_fetcher(results))
        self.assertEqual(found["lat"], 51.1293831)

    def test_ignores_points_outside_city(self):
        results = [nominatim_result(43.238949, 76.889709, "37а", "проспект Туран")]
        with self.assertRaises(geocoding.GeocodeError):
            geocoding.geocode_address("пр. Туран, 37А", fetcher=fake_fetcher(results))

    def test_empty_results_give_readable_error(self):
        with self.assertRaises(geocoding.GeocodeError) as ctx:
            geocoding.geocode_address("ул. Несуществующая, 999", fetcher=fake_fetcher([]))
        self.assertIn("Не удалось найти адрес", str(ctx.exception))

    def test_unknown_city_is_rejected(self):
        with self.assertRaises(geocoding.GeocodeError):
            geocoding.geocode_address("ул. Абая, 8", city="almaty", fetcher=fake_fetcher([]))

    def test_seed_has_enough_accurate_branches(self):
        import json
        from pathlib import Path
        rows = json.loads(Path("backend/branches_seed.json").read_text(encoding="utf-8"))
        self.assertGreaterEqual(len(rows), 40)
        self.assertEqual(len({row["id"] for row in rows}), len(rows))
        for row in rows:
            self.assertTrue(geocoding.in_city(row["city"], row["lat"], row["lon"]), row["id"])

    def test_branch_id_slug(self):
        from backend.branches import make_branch_id
        self.assertEqual(make_branch_id("Zebra", "пр. Мангилик Ел, 19"), "zebra-mangilik-el-19")
        self.assertEqual(make_branch_id("Master", "пр. Туран, 37А"), "master-turan-37a")
        self.assertEqual(make_branch_id("Ayu", "рядом с 4-й поликлиникой"), "ayu-ryadom-s-4-y-poliklinikoy")


if __name__ == "__main__":
    unittest.main()
