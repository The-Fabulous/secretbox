// A map-only easter egg, not a cafe network or a price catalogue.
// The coordinates and address come from the restaurant's own Wolt map link.
export const DOOM_KFC = Object.freeze({
  id: 'kfc-keruen-city-astana',
  shop: 'KFC',
  title: 'KFC · Doctor Doom',
  address: 'ТРЦ KeruenCity, Коргалжынское шоссе, 1',
  city: 'astana',
  lat: 51.14555827,
  lon: 71.41415802,
  url: 'https://wolt.com/ru/kaz/nur-sultan/restaurant/kfc-keruen-city-astana',
});
export const DOOM_COLOR = '#79ef2b';
export function isDoomPoint(id) { return id === DOOM_KFC.id; }
export function specialMapUrl(id) { return isDoomPoint(id) ? DOOM_KFC.url : null; }
export function appendMapPoints(branches, city) {
  const regular = branches.filter(branch => !isDoomPoint(branch.id));
  return city === DOOM_KFC.city ? [...regular, DOOM_KFC] : regular;
}
