// Филиалы для карты (только Астана). `shop` должен совпадать с именем файла objects/<shop>_menu.json.
// Адреса и координаты взяты из Google Maps и 2ГИС, на месте командой не проверены.
// Чтобы добавить филиал: новая строка с уникальным id и координатами (lat, lon).
export const CITIES = [
  { id: 'astana', label: 'Astana' },
];

export const BRANCHES = [
  { id: 'zebra-satbaev-14', shop: 'Zebra', city: 'astana', address: 'ул. Каныша Сатпаева, 14', lat: 51.14518, lon: 71.47372 },
  { id: 'zebra-uly-dala-1b', shop: 'Zebra', city: 'astana', address: 'пр. Улы Дала, 1б', lat: 51.09999, lon: 71.39989 },
  { id: 'zebra-dostyk-8', shop: 'Zebra', city: 'astana', address: 'ул. Достык, 8', lat: 51.12699, lon: 71.42016 },
  { id: 'zebra-auezov-17', shop: 'Zebra', city: 'astana', address: 'ул. Мухтара Ауэзова, 17', lat: 51.16895, lon: 71.42355 },
  { id: 'zebra-turan-42', shop: 'Zebra', city: 'astana', address: 'пр. Туран, 42', lat: 51.11455, lon: 71.40101 },
  { id: 'zebra-mega-silk-way', shop: 'Zebra', city: 'astana', address: 'ТРЦ MEGA Silk Way, пр. Кабанбай батыра, 62', lat: 51.08878, lon: 71.41043 },
  { id: 'zebra-e900-2', shop: 'Zebra', city: 'astana', address: 'ул. Е-900, 2', lat: 51.13209, lon: 71.39324 },
  { id: 'master-qabanbay-60-18', shop: 'Master', city: 'astana', address: 'пр. Кабанбай батыра, 60/18', lat: 51.09058, lon: 71.40828 },
  { id: 'master-syganak-15', shop: 'Master', city: 'astana', address: 'ул. Сыганак, 15', lat: 51.13003, lon: 71.38415 },
  { id: 'master-qonayev-35', shop: 'Master', city: 'astana', address: 'ул. Динмухамеда Кунаева, 35', lat: 51.12984, lon: 71.4376 },
  { id: 'master-respublika-10', shop: 'Master', city: 'astana', address: 'пр. Республики, 10', lat: 51.16055, lon: 71.42944 },
  { id: 'master-mangilik-el-36', shop: 'Master', city: 'astana', address: 'пр. Мангилик Ел, 36', lat: 51.10658, lon: 71.43168 },
  { id: 'master-express-qabanbay-6-1', shop: 'Master', city: 'astana', address: 'пр. Кабанбай батыра, 6/1 (Master Coffee Express)', lat: 51.14649, lon: 71.4237 },
  { id: 'master-express-tauelsizdik-21-1', shop: 'Master', city: 'astana', address: 'пр. Тауелсиздик, 21/1 (Master Coffee Express)', lat: 51.14557, lon: 71.45912 },
  { id: 'espressoday-qabanbay-9-4', shop: 'Espressoday', city: 'astana', address: 'пр. Кабанбай батыра, 9/4', lat: 51.14498, lon: 71.42107 },
  { id: 'espressoday-qabanbay-41b', shop: 'Espressoday', city: 'astana', address: 'пр. Кабанбай батыра, 41б', lat: 51.11734, lon: 71.4102 },
  { id: 'espressoday-bokeikhan-16', shop: 'Espressoday', city: 'astana', address: 'ул. Алихана Бокейхана, 16', lat: 51.10795, lon: 71.43453 },
  { id: 'espressoday-uly-dala-33', shop: 'Espressoday', city: 'astana', address: 'пр. Улы Дала, 33', lat: 51.09969, lon: 71.40169 },
  { id: 'espressoday-dostyk-5', shop: 'Espressoday', city: 'astana', address: 'ул. Достык, 5', lat: 51.12777, lon: 71.42138 },
  { id: 'espressoday-polyclinic-4', shop: 'Espressoday', city: 'astana', address: 'рядом с 4-й поликлиникой (5C63+C24)', lat: 51.16092, lon: 71.40263 },
  { id: 'espressoday-e899', shop: 'Espressoday', city: 'astana', address: 'район ул. Е-899, ЖК Aqua (49JP+XW)', lat: 51.13203, lon: 71.38773 },
  { id: 'slon-turan-5-1', shop: 'Slon', city: 'astana', address: 'пр. Туран, 5/1 С', lat: 51.15176, lon: 71.40947 },
  { id: 'slon-e899-1-1', shop: 'Slon', city: 'astana', address: 'ул. Е-899, 1/1', lat: 51.13254, lon: 71.38785 },
  { id: 'ayu-abay-8a', shop: 'Ayu', city: 'astana', address: 'пр. Абая, 8а', lat: 51.16536, lon: 71.40388 },
  { id: 'ayu-korgalzhyn-13-3', shop: 'Ayu', city: 'astana', address: 'шоссе Коргалжын, 13/3 (3 этаж)', lat: 51.14718, lon: 71.381 },
];
