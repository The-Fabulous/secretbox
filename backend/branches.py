"""Cafe branches: SQL table, data loader and the public GeoJSON endpoint."""
import json
import re
from pathlib import Path

from fastapi import APIRouter, Query, Response

from .config import BRANCHES_SEED
from .database import connect_db

router = APIRouter()
ID_PATTERN = re.compile(r"[a-z0-9-]+")
FIELDS = ("id", "shop", "city", "address", "lat", "lon")


def validate_branch(row):
    """Return a clean branch dict or raise ValueError with a readable reason."""
    missing = [field for field in FIELDS if row.get(field) in (None, "")]
    if missing:
        raise ValueError(f"{row.get('id', '?')}: нет полей {', '.join(missing)}")
    branch = {field: row[field] for field in FIELDS}
    if not ID_PATTERN.fullmatch(str(branch["id"])):
        raise ValueError(f"{branch['id']}: id только из a-z, 0-9 и дефиса")
    branch["lat"], branch["lon"] = float(branch["lat"]), float(branch["lon"])
    if not (-90 <= branch["lat"] <= 90 and -180 <= branch["lon"] <= 180):
        raise ValueError(f"{branch['id']}: координаты вне диапазона")
    return branch


def load_branches(rows, overwrite=False):
    """Write branches into the table. overwrite=False keeps rows already edited in the database."""
    branches = [validate_branch(row) for row in rows]
    verb = "REPLACE" if overwrite else "IGNORE"
    with connect_db() as conn:
        with conn:
            conn.executemany(
                f"INSERT OR {verb} INTO branches (id, shop, city, address, lat, lon) "
                "VALUES (:id, :shop, :city, :address, :lat, :lon)",
                branches,
            )
    return len(branches)


def seed_branches(path: Path = BRANCHES_SEED):
    """On startup add branches from the repository file that are not in the database yet."""
    if path.is_file():
        load_branches(json.loads(path.read_text(encoding="utf-8")))


def read_branches(city=None):
    query = "SELECT id, shop, city, address, lat, lon FROM branches"
    params = ()
    if city:
        query += " WHERE city = ?"
        params = (city,)
    with connect_db() as conn:
        rows = conn.execute(query + " ORDER BY shop, address", params).fetchall()
    return [dict(zip(FIELDS, row)) for row in rows]


def to_geojson(branches):
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "id": branch["id"],
                "geometry": {"type": "Point", "coordinates": [branch["lon"], branch["lat"]]},
                "properties": {key: branch[key] for key in ("id", "shop", "city", "address")},
            }
            for branch in branches
        ],
    }


@router.get("/api/branches")
def list_branches(response: Response, city: str | None = Query(None, max_length=40)):
    """Public: the map must work for guests too."""
    response.headers["Cache-Control"] = "public, max-age=60"
    return to_geojson(read_branches(city))
