// One colour per cafe, shared by map pins, legend chips and the branch list.
export const SHOP_COLORS = {
  Zebra: '#6b4a33',
  Master: '#b16747',
  Espressoday: '#3f6b5a',
  Ayu: '#b08a3e',
  Slon: '#4c5d7a',
};

const FALLBACK = ['#8a6f5c', '#7a5c8a', '#5c7a8a', '#8a7a5c'];

export function shopColor(shop) {
  if (SHOP_COLORS[shop]) return SHOP_COLORS[shop];
  let hash = 0;
  for (const char of String(shop)) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FALLBACK[hash % FALLBACK.length];
}

export function withAlpha(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
