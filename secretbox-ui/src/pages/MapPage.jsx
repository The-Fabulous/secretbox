import { useMemo, useState } from 'react';
import BranchMap from '../components/BranchMap';
import { api, authConfig } from '../api';
import { cityLabel } from '../hooks/useBranches';
import { defaultHours, display, parseDaily } from '../utils/branchHours';
import { shopColor } from '../shopColors';
import { branchMapHref } from '../utils/branchMenuUrl';
import { DOOM_KFC, DOOM_COLOR, appendMapPoints, isDoomPoint } from '../utils/specialMapPoints';

export default function MapPage({ shops, branches: allBranches, mapCity, setMapCity, token, reloadBranches }) {
  const [shop, setShop] = useState(shops[0] || '');
  const [address, setAddress] = useState('');
  const [opens, setOpens] = useState('');
  const [closes, setCloses] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ error: '', ok: '' });
  const [hiddenShops, setHiddenShops] = useState(() => new Set());
  const cities = useMemo(() => [...new Set(allBranches.map((branch) => branch.city))], [allBranches]);
  // Показываем только кофейни, которые есть на сайте.
  const branches = useMemo(
    () => appendMapPoints(allBranches.filter((branch) => branch.city === mapCity && shops.includes(branch.shop)), mapCity),
    [allBranches, shops, mapCity],
  );
  const visibleBranches = useMemo(
    () => branches.filter((branch) => !hiddenShops.has(branch.shop)),
    [branches, hiddenShops],
  );
  const missing = shops.filter((name) => !branches.some((branch) => branch.shop === name && !isDoomPoint(branch.id)));
  const mapShops = mapCity === DOOM_KFC.city ? [...new Set([...shops, DOOM_KFC.shop])] : shops;

  function toggleShop(name) {
    setHiddenShops((current) => {
      const next = new Set(current);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  }

  async function submitBranch(event) {
    event.preventDefault();
    if (!shop || !address.trim()) return;
    const hours = opens || closes ? parseDaily(opens + '–' + closes) : null;
    if ((opens || closes) && !hours) {
      setStatus({ error: 'Set both times, and use different opening and closing times.', ok: '' });
      return;
    }
    setBusy(true);
    setStatus({ error: '', ok: '' });
    try {
      const { data } = await api.post('/api/branches', { shop, address, city: mapCity, ...(hours ? { hours: hours.start + '–' + hours.end } : {}) }, authConfig(token));
      setStatus({ error: '', ok: `Added: ${data.properties.shop}, ${data.properties.address} (${data.geometry.coordinates[1].toFixed(5)}, ${data.geometry.coordinates[0].toFixed(5)})` });
      setAddress('');
      setOpens('');
      setCloses('');
      reloadBranches?.();
    } catch (error) {
      setStatus({ error: error.response?.data?.detail || error.message, ok: '' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">FIND A CUP</p>
          <h2>Cafe map</h2>
          <p className="panel-description">
            {branches.length} locations in {cityLabel(mapCity)}. Pick a marker or an address to open its menu. KFC opens Wolt in a new tab.
          </p>
        </div>
      </div>
      {cities.length > 1 && (
        <div className="category-bar" role="group" aria-label="City">
          {cities.map((city) => (
            <button
              type="button"
              key={city}
              className={mapCity === city ? 'category-chip active' : 'category-chip'}
              aria-pressed={mapCity === city}
              onClick={() => setMapCity(city)}
            >
              {cityLabel(city)}
            </button>
          ))}
        </div>
      )}
      <div className="map-legend" role="group" aria-label="Filter by cafe">
        {mapShops.map((name) => {
          const count = branches.filter((branch) => branch.shop === name).length;
          const shown = !hiddenShops.has(name);
          return (
            <button
              type="button"
              key={name}
              className={name === DOOM_KFC.shop ? "legend-chip doom-legend" : "legend-chip"}
              aria-pressed={shown}
              onClick={() => toggleShop(name)}
              title={shown ? `Hide ${name}` : `Show ${name}`}
            >
              <i className="legend-dot" style={{ background: name === DOOM_KFC.shop ? DOOM_COLOR : shopColor(name) }} />
              {name}
              <span className="legend-count">{count}</span>
            </button>
          );
        })}
      </div>
      <div className="map-layout">
        <aside className="branch-list">
          <p className="section-label">BRANCHES <span>{visibleBranches.length}</span></p>
          {visibleBranches.map((branch) => (
            <a className={isDoomPoint(branch.id) ? "branch-link doom-branch" : "branch-link"} key={branch.id} href={branchMapHref(branch)} target={isDoomPoint(branch.id) ? "_blank" : undefined} rel={isDoomPoint(branch.id) ? "noopener noreferrer" : undefined}>
              <strong>
                <i className="legend-dot" style={{ background: isDoomPoint(branch.id) ? DOOM_COLOR : shopColor(branch.shop) }} />
                {isDoomPoint(branch.id) ? DOOM_KFC.title : branch.shop}
              </strong>
              <small>{branch.address}</small>
              <small>{isDoomPoint(branch.id) ? 'Wolt ↗' : display(branch, navigator.language.startsWith('ru') ? 'ru' : 'en')}</small>
            </a>
          ))}
          {missing.length > 0 && <p className="empty-note">No address added yet: {missing.join(', ')}</p>}
          {token && (
            <form className="branch-form" onSubmit={submitBranch}>
              <p className="section-label">ADD A BRANCH</p>
              <label>
                Cafe
                <select value={shop} onChange={(event) => setShop(event.target.value)}>
                  {shops.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </label>
              <label>
                Address
                <input
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="e.g. пр. Туран, 37А"
                  required
                  minLength={3}
                />
              </label>
              <p className="empty-note">Default daily hours: {defaultHours}. Leave both times blank to use them.</p>
              <label>Opens <input type="time" value={opens} onChange={(event) => setOpens(event.target.value)} /></label>
              <label>Closes <input type="time" value={closes} onChange={(event) => setCloses(event.target.value)} /></label>
              <button className="button button-primary" type="submit" disabled={busy}>
                {busy ? 'Finding on map...' : 'Add branch'}
              </button>
              {status.ok && <p className="branch-form-ok" role="status">{status.ok}</p>}
              {status.error && <p className="branch-form-error" role="alert">{status.error}</p>}
            </form>
          )}
        </aside>
        {visibleBranches.length
          ? <BranchMap branches={visibleBranches} />
          : <p className="empty-note map-empty">No branches to show. Turn a cafe back on in the legend above.</p>}
      </div>
    </section>
  );
}
