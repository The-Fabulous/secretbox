"""Cafe branches: SQL table, data loader and the public GeoJSON endpoint."""
import json
import math
import re
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from .auth import verify_token
from .config import BRANCHES_SEED, DATA_DIR
from .database import connect_db
from .geocoding import (
    STREET_PREFIX_RE,
    GeocodeError,
    clean_address,
    geocode_address,
    in_city,
    normalize_address,
    transliterate,
)
from .schemas import BranchCreate

router = APIRouter()
ID_PATTERN = re.compile(r"[a-z0-9-]+")
FIELDS = ("id", "shop", "city", "address", "lat", "lon")
BRANCH_COLUMNS = (*FIELDS, "hours")
HOURS_PATTERN = re.compile(r"((?:[01][0-9]|2[0-3]):[0-5][0-9])[–-]((?:[01][0-9]|2[0-3]):[0-5][0-9])")


class DuplicateBranch(ValueError):
    """A branch with the same id or the same shop at the same place already exists."""


def validate_branch(row):
    """Return a clean branch dict or raise ValueError with a readable reason."""
    missing = [field for field in FIELDS if row.get(field) in (None, "")]
    if missing:
        raise ValueError(f"{row.get('id', '?')}: нет полей {', '.join(missing)}")
    branch = {field: row[field] for field in FIELDS}
    hours = row.get("hours")
    if hours is not None:
        match = HOURS_PATTERN.fullmatch(hours) if isinstance(hours, str) else None
        if not match or match[1] == match[2]:
            raise ValueError("Часы работы: укажите разные время открытия и закрытия в формате ЧЧ:ММ–ЧЧ:ММ")
        hours = f"{match[1]}–{match[2]}"
    branch["hours"] = hours
    if not ID_PATTERN.fullmatch(str(branch["id"])):
        raise ValueError(f"{branch['id']}: id только из a-z, 0-9 и дефиса")
    branch["lat"], branch["lon"] = float(branch["lat"]), float(branch["lon"])
    if not (-90 <= branch["lat"] <= 90 and -180 <= branch["lon"] <= 180):
        raise ValueError(f"{branch['id']}: координаты вне диапазона")
    return branch


def known_shops():
    return sorted(path.name[: -len("_menu.json")] for path in DATA_DIR.glob("*_menu.json"))


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", transliterate(text)).strip("-")


def make_branch_id(shop, address):
    parts = [part.strip() for part in clean_address(address).split(",") if part.strip()]
    parts = [STREET_PREFIX_RE.sub("", part) for part in parts]
    slug = "-".join(filter(None, [slugify(shop), *(slugify(part) for part in parts)]))
    slug = slug[:60].strip("-") or slugify(shop) or "branch"
    return slug


def unique_branch_id(shop, address, taken_ids):
    base = make_branch_id(shop, address)
    candidate, suffix = base, 2
    while candidate in taken_ids:
        candidate = f"{base}-{suffix}"
        suffix += 1
    return candidate


def distance_meters(lat1, lon1, lat2, lon2):
    radius = 6_371_000
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = phi2 - phi1
    d_lambda = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return 2 * radius * math.asin(math.sqrt(a))


def find_duplicate(branch, existing, skip_id=None):
    """A branch is a duplicate when the same cafe is at the same address or within 50 m."""
    address_key = normalize_address(branch["address"])
    for other in existing:
        if other["id"] == skip_id or other["shop"] != branch["shop"]:
            continue
        same_address = normalize_address(other["address"]) == address_key
        near = distance_meters(other["lat"], other["lon"], branch["lat"], branch["lon"]) <= 50
        if same_address or near:
            return other
    return None


def create_branch(data, overwrite=False, geocoder=geocode_address):
    """Validate, geocode (when coordinates are missing) and save one new branch."""
    shop = str(data.get("shop", "")).strip()
    address = " ".join(str(data.get("address", "")).split())
    city = str(data.get("city") or "astana").strip().lower()
    shops = known_shops()
    if shop not in shops:
        raise ValueError(f"Неизвестная кофейня «{shop}». Доступны: {', '.join(shops)}")
    if not address:
        raise ValueError("Укажите адрес")
    lat, lon = data.get("lat"), data.get("lon")
    if lat is None and lon is None:
        found = geocoder(address, city)
        lat, lon = found["lat"], found["lon"]
    elif lat is None or lon is None:
        raise ValueError("Нужны обе координаты: lat и lon")
    row = {
        "id": data.get("id") or None,
        "shop": shop,
        "city": city,
        "address": address,
        "lat": lat,
        "lon": lon,
        "hours": data.get("hours"),
    }
    if row["id"] is None:
        taken = {branch["id"] for branch in read_branches()}
        row["id"] = unique_branch_id(shop, address, taken)
    branch = validate_branch(row)
    if not in_city(city, branch["lat"], branch["lon"]):
        raise GeocodeError(f"Координаты вне города «{city}»: {branch['lat']}, {branch['lon']}")
    existing = read_branches()
    if branch["id"] in {other["id"] for other in existing} and not overwrite:
        raise DuplicateBranch(f"Филиал с id «{branch['id']}» уже есть. Измените id или используйте перезапись.")
    duplicate = find_duplicate(branch, existing, skip_id=branch["id"] if overwrite else None)
    if duplicate:
        raise DuplicateBranch(
            f"Такой филиал уже есть: {duplicate['shop']}, {duplicate['address']} (id: {duplicate['id']})"
        )
    statement = (
        "INSERT OR REPLACE INTO branches (id, shop, city, address, lat, lon, hours) "
        "VALUES (:id, :shop, :city, :address, :lat, :lon, :hours)"
        if overwrite
        else "INSERT INTO branches (id, shop, city, address, lat, lon, hours) "
        "VALUES (:id, :shop, :city, :address, :lat, :lon, :hours)"
    )
    with connect_db() as conn:
        with conn:
            conn.execute(statement, branch)
    return branch


def load_branches(rows, overwrite=False):
    """Write branches into the table. overwrite=False keeps rows already edited in the database."""
    branches = [validate_branch(row) for row in rows]
    verb = "REPLACE" if overwrite else "IGNORE"
    with connect_db() as conn:
        with conn:
            conn.executemany(
                f"INSERT OR {verb} INTO branches (id, shop, city, address, lat, lon, hours) "
                "VALUES (:id, :shop, :city, :address, :lat, :lon, :hours)",
                branches,
            )
    return len(branches)


def seed_branches(path: Path = BRANCHES_SEED):
    """On startup add branches from the repository file that are not in the database yet."""
    if path.is_file():
        load_branches(json.loads(path.read_text(encoding="utf-8")))


def read_branches(city=None):
    query = "SELECT id, shop, city, address, lat, lon, hours FROM branches"
    params = ()
    if city:
        query += " WHERE city = ?"
        params = (city,)
    with connect_db() as conn:
        rows = conn.execute(query + " ORDER BY shop, address", params).fetchall()
    return [dict(zip(BRANCH_COLUMNS, row)) for row in rows]


def to_geojson(branches):
    return {
        "type": "FeatureCollection",
        "features": [
            {
                "type": "Feature",
                "id": branch["id"],
                "geometry": {"type": "Point", "coordinates": [branch["lon"], branch["lat"]]},
                "properties": {**{key: branch[key] for key in ("id", "shop", "city", "address")},
                               **({"hours": branch["hours"]} if branch.get("hours") else {})},
            }
            for branch in branches
        ],
    }


@router.get("/api/branches")
def list_branches(response: Response, city: str | None = Query(None, max_length=40)):
    """Public: the map must work for guests too."""
    response.headers["Cache-Control"] = "public, max-age=60"
    return to_geojson(read_branches(city))


@router.post("/api/branches", status_code=201)
def add_branch(data: BranchCreate, username: str = Depends(verify_token)):
    """Signed-in users add a branch; missing coordinates are found from the address."""
    try:
        branch = create_branch(data.model_dump())
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return to_geojson([branch])["features"][0]
