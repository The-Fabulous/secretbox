// Филиалы для карты. `shop` должен совпадать с именем файла objects/<shop>_menu.json.
// ВАЖНО: список неполный, адреса и координаты взяты из поиска по картам и командой не проверены.
// Чтобы добавить филиал: новая строка с уникальным id и координатами (lat, lon).
export const CITIES = [
  { id: 'astana', label: 'Astana' },
  { id: 'kyzylorda', label: 'Kyzylorda' },
];

export const BRANCHES = [
  { id: 'zebra-satbaev-14', shop: 'Zebra', city: 'astana', address: 'ул. Каныша Сатпаева, 14', lat: 51.14518, lon: 71.47372 },
  { id: 'zebra-uly-dala-1b', shop: 'Zebra', city: 'astana', address: 'пр. Улы Дала, 1б', lat: 51.09999, lon: 71.39989 },
  { id: 'zebra-dostyk-8', shop: 'Zebra', city: 'astana', address: 'ул. Достык, 8', lat: 51.12699, lon: 71.42016 },
  { id: 'zebra-auezov-17', shop: 'Zebra', city: 'astana', address: 'ул. Мухтара Ауэзова, 17', lat: 51.16895, lon: 71.42355 },
  { id: 'master-qabanbay-60-18', shop: 'Master', city: 'astana', address: 'пр. Кабанбай батыра, 60/18', lat: 51.09058, lon: 71.40828 },
  { id: 'master-syganak-15', shop: 'Master', city: 'astana', address: 'ул. Сыганак, 15', lat: 51.13003, lon: 71.38415 },
  { id: 'master-qonayev-35', shop: 'Master', city: 'astana', address: 'ул. Динмухамеда Кунаева, 35', lat: 51.12984, lon: 71.4376 },
  { id: 'master-respublika-10', shop: 'Master', city: 'astana', address: 'пр. Республики, 10', lat: 51.16055, lon: 71.42944 },
  { id: 'espressoday-qabanbay-9-4', shop: 'Espressoday', city: 'astana', address: 'пр. Кабанбай батыра, 9/4', lat: 51.14498, lon: 71.42107 },
  { id: 'espressoday-bokeikhan-16', shop: 'Espressoday', city: 'astana', address: 'ул. Алихана Бокейхана, 16', lat: 51.10795, lon: 71.43453 },
  { id: 'espressoday-dostyk-5', shop: 'Espressoday', city: 'astana', address: 'ул. Достык, 5', lat: 51.12777, lon: 71.42138 },
  { id: 'zebra-baitursynov-48', shop: 'Zebra', city: 'kyzylorda', address: 'ул. Ахмета Байтурсынова, 48', lat: 44.84331, lon: 65.50745 },
  { id: 'master-kyzylorda', shop: 'Master', city: 'kyzylorda', address: 'RFVX+VJ3 (plus code)', lat: 44.82905, lon: 65.4979 },
];
