"""Turn a street address into map coordinates using OpenStreetMap Nominatim."""
import re
import threading
import time
import urllib.parse

import requests

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "SecretBoxCafeMap/1.0 (branch geocoder)"
MIN_INTERVAL = 1.1  # Nominatim asks for at most one request per second.

# City id -> (label for queries, bounds lat_min, lat_max, lon_min, lon_max).
CITY_BOUNDS = {
    "astana": ("Астана", 50.90, 51.35, 71.10, 71.80),
}

TRANSLIT = {
    "а": "a", "ә": "a", "б": "b", "в": "v", "г": "g", "ғ": "g", "д": "d", "е": "e", "ё": "e",
    "ж": "zh", "з": "z", "и": "i", "й": "y", "к": "k", "қ": "k", "л": "l", "м": "m", "н": "n",
    "ң": "n", "о": "o", "ө": "o", "п": "p", "р": "r", "с": "s", "т": "t", "у": "u", "ұ": "u",
    "ү": "u", "ф": "f", "х": "h", "һ": "h", "ц": "ts", "ч": "ch", "ш": "sh", "щ": "sch",
    "ъ": "", "ы": "y", "і": "i", "ь": "", "э": "e", "ю": "yu", "я": "ya",
}

HOUSE_RE = re.compile(r"(?:^|[\s,.])(\d+[а-яёa-z]?(?:/\d+[а-яёa-z]?)?)(?=$|[\s,.])", re.IGNORECASE)
PLUS_CODE_RE = re.compile(r"\b[0-9A-Z]{4}\+[0-9A-Z]{2,3}\b", re.IGNORECASE)
PARENS_RE = re.compile(r"\([^)]*\)")
ABBREVIATIONS = (
    (re.compile(r"(?<![а-яёa-z])пр\.\s*", re.IGNORECASE), "проспект "),
    (re.compile(r"(?<![а-яёa-z])просп\.\s*", re.IGNORECASE), "проспект "),
    (re.compile(r"(?<![а-яёa-z])ул\.\s*", re.IGNORECASE), "улица "),
    (re.compile(r"(?<![а-яёa-z])бул\.\s*", re.IGNORECASE), "бульвар "),
    (re.compile(r"(?<![а-яёa-z])ш\.\s*", re.IGNORECASE), "шоссе "),
    (re.compile(r"(?<![а-яёa-z])пер\.\s*", re.IGNORECASE), "переулок "),
    (re.compile(r"(?<![а-яёa-z])мкр\.\s*", re.IGNORECASE), "микрорайон "),
)
STREET_PREFIX_RE = re.compile(
    r"^(?:пр(?:оспект|\.)?|ул(?:ица|\.)?|ш(?:оссе|\.)?|бул(?:ьвар|\.)?|пер(?:еулок|\.)?|мкр(?:орайон|\.)?)\s*",
    re.IGNORECASE,
)

# Street names that people write differently from OpenStreetMap.
STREET_ALIASES = {
    "нуршаихова": "Азильхана Нуршайыкова",
}

_lock = threading.Lock()
_last_call = 0.0


class GeocodeError(ValueError):
    """The address could not be placed on the map; the message is for the user."""


def transliterate(text):
    return "".join(TRANSLIT.get(char, char) for char in text.lower())


def normalize_address(address):
    """Lower-case text without punctuation, used to compare addresses."""
    text = address.lower().replace("ё", "е")
    text = re.sub(r"[^a-zа-я0-9]+", " ", text)
    return " ".join(text.split())


def clean_address(address):
    """Drop floor notes, plus codes and other extras the geocoder does not understand."""
    text = PARENS_RE.sub(" ", address)
    text = PLUS_CODE_RE.sub(" ", text)
    for pattern, replacement in ABBREVIATIONS:
        text = pattern.sub(replacement, text)
    for written, mapped in STREET_ALIASES.items():
        text = re.sub(rf"(?<![а-яёa-z]){re.escape(written)}(?![а-яёa-z])", mapped, text, flags=re.IGNORECASE)
    return " ".join(text.replace(";", ",").split()).strip(" ,")


def extract_house_number(address):
    matches = HOUSE_RE.findall(clean_address(address))
    return matches[-1].lower() if matches else None


def _house_key(number):
    return re.sub(r"\s+", "", number.lower().replace("ё", "е")) if number else None


def _road_tokens(address):
    parts = [part.strip() for part in clean_address(address).split(",") if part.strip()]
    for part in parts:
        word = STREET_PREFIX_RE.sub("", part).strip()
        if not HOUSE_RE.fullmatch(word) and not re.fullmatch(
            r"\d+[а-яёa-z]?(?:/\d+[а-яёa-z]?)?", word, re.IGNORECASE
        ):
            tokens = {transliterate(token) for token in re.findall(r"[A-Za-zА-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүҺһІі0-9]+", word)}
            tokens = {token for token in tokens if len(token) > 1 or token.isdigit()}
            if tokens:
                return tokens
    return set()


def in_city(city, lat, lon):
    entry = CITY_BOUNDS.get(city)
    if not entry:
        raise GeocodeError(f"Город «{city}» пока не поддерживается")
    _, lat_min, lat_max, lon_min, lon_max = entry
    return lat_min <= lat <= lat_max and lon_min <= lon <= lon_max


def _nominatim_search(params):
    url = NOMINATIM_URL + "?" + urllib.parse.urlencode(params)
    response = requests.get(url, headers={"User-Agent": USER_AGENT}, timeout=15)
    response.raise_for_status()
    return response.json()


def _rate_limited(fetcher, params):
    global _last_call
    if fetcher is _nominatim_search:
        with _lock:
            wait = MIN_INTERVAL - (time.monotonic() - _last_call)
            if wait > 0:
                time.sleep(wait)
            _last_call = time.monotonic()
    return fetcher(params)


def geocode_address(address, city="astana", fetcher=None):
    """Return {lat, lon, display_name} for an address, or raise GeocodeError."""
    entry = CITY_BOUNDS.get(city)
    if not entry:
        raise GeocodeError(f"Город «{city}» пока не поддерживается")
    city_label, lat_min, lat_max, lon_min, lon_max = entry
    cleaned = clean_address(address)
    if not cleaned:
        raise GeocodeError("Пустой адрес")
    house = _house_key(extract_house_number(cleaned))
    roads = _road_tokens(cleaned)
    params = {
        "q": f"{cleaned}, {city_label}, Казахстан",
        "format": "jsonv2",
        "addressdetails": 1,
        "limit": 8,
        "countrycodes": "kz",
        "accept-language": "ru",
        "viewbox": f"{lon_min},{lat_max},{lon_max},{lat_min}",
        "bounded": 1,
    }
    try:
        results = _rate_limited(fetcher or _nominatim_search, params)
    except (requests.RequestException, ValueError) as error:
        raise GeocodeError(f"Сервис геокодирования недоступен: {error}") from error
    if not isinstance(results, list):
        results = []

    candidates = []
    seen_houses = []
    for result in results:
        try:
            lat, lon = float(result["lat"]), float(result["lon"])
        except (KeyError, TypeError, ValueError):
            continue
        if not (lat_min <= lat <= lat_max and lon_min <= lon <= lon_max):
            continue
        found_house = _house_key(result.get("address", {}).get("house_number"))
        house_score = 0
        if house and found_house:
            if found_house == house:
                house_score = 2
            elif found_house.startswith(house + "/"):
                # "дом 6" often matches building "6/1" on the map.
                house_score = 1
            else:
                seen_houses.append(result.get("address", {}).get("house_number"))
                continue
        elif house and not found_house:
            continue
        road = transliterate(result.get("address", {}).get("road", ""))
        road_hits = sum(1 for token in roads if token and token in road)
        if roads and not road_hits:
            # The street name must appear somewhere in the matched address or display name.
            display = transliterate(result.get("display_name", ""))
            road_hits = sum(1 for token in roads if token and token in display)
        if roads and not road_hits:
            continue
        score = road_hits * 2 + house_score + (1 if result.get("type") == "house" else 0)
        candidates.append((score, result, lat, lon))

    if not candidates:
        if house and seen_houses:
            found = ", ".join(dict.fromkeys(str(number) for number in seen_houses))
            raise GeocodeError(
                f"На карте нет дома {house} по адресу «{address}» (найдены только номера: {found}). Уточните адрес."
            )
        raise GeocodeError(f"Не удалось найти адрес «{address}» на карте. Проверьте улицу и номер дома.")

    candidates.sort(key=lambda item: item[0], reverse=True)
    _, best, lat, lon = candidates[0]
    return {
        "lat": round(lat, 7),
        "lon": round(lon, 7),
        "display_name": best.get("display_name", ""),
    }
