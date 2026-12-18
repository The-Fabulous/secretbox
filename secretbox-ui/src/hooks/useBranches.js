import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import seed from '../../../backend/branches_seed.json';

// GeoJSON из API -> плоский список. Координаты в GeoJSON идут как [lon, lat].
export function fromGeoJson(collection) {
  return (collection?.features || []).map(({ geometry, properties }) => ({
    ...properties,
    lon: geometry.coordinates[0],
    lat: geometry.coordinates[1],
  }));
}

export const CITY_LABELS = { astana: 'Astana' };
export const cityLabel = (id) => CITY_LABELS[id] || id;

// Филиалы берём из базы через API; если сервер недоступен (гостевой режим,
// спящий хостинг), показываем копию, вшитую в сборку.
export default function useBranches() {
  const [branches, setBranches] = useState(seed);

  const reload = useCallback(() => {
    let cancelled = false;
    api.get('/api/branches', { timeout: 8000 })
      .then(({ data }) => {
        const loaded = fromGeoJson(data);
        if (!cancelled && loaded.length) setBranches(loaded);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  useEffect(() => reload(), [reload]);

  return { branches, reload };
}
