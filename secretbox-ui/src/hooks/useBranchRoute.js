import { useSyncExternalStore } from 'react';

// Адрес вида #/branch/<id>: работает и на GitHub Pages, и в FastAPI без настройки сервера.
const subscribe = (onChange) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const readBranchId = () => window.location.hash.match(/^#\/branch\/([a-z0-9-]+)$/)?.[1] || '';

export default function useBranchRoute() {
  return useSyncExternalStore(subscribe, readBranchId);
}
