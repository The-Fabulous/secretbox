import { useMemo, useState } from 'react';
import BranchMap from '../components/BranchMap';
import { api, authConfig } from '../api';
import { cityLabel } from '../hooks/useBranches';
import { shopColor } from '../shopColors';

export default function MapPage({ shops, branches: allBranches, mapCity, setMapCity, token, reloadBranches }) {
  const [shop, setShop] = useState(shops[0] || '');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ error: '', ok: '' });
  const [hiddenShops, setHiddenShops] = useState(() => new Set());
  const cities = useMemo(() => [...new Set(allBranches.map((branch) => branch.city))], [allBranches]);
  // Показываем только кофейни, которые есть на сайте.
  const branches = useMemo(
    () => allBranches.filter((branch) => branch.city === mapCity && shops.includes(branch.shop)),
    [allBranches, shops, mapCity],
  );
  const visibleBranches = useMemo(
    () => branches.filter((branch) => !hiddenShops.has(branch.shop)),
    [branches, hiddenShops],
  );
  const missing = shops.filter((name) => !branches.some((branch) => branch.shop === name));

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
    setBusy(true);
    setStatus({ error: '', ok: '' });
    try {
      const { data } = await api.post('/api/branches', { shop, address, city: mapCity }, authConfig(token));
      setStatus({ error: '', ok: `Added: ${data.properties.shop}, ${data.properties.address} (${data.geometry.coordinates[1].toFixed(5)}, ${data.geometry.coordinates[0].toFixed(5)})` });
      setAddress('');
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
            {branches.length} branches in {cityLabel(mapCity)}. Pick a marker or an address to open the branch page.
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
        {shops.map((name) => {
          const count = branches.filter((branch) => branch.shop === name).length;
          const shown = !hiddenShops.has(name);
          return (
            <button
              type="button"
              key={name}
              className="legend-chip"
              aria-pressed={shown}
              onClick={() => toggleShop(name)}
              title={shown ? `Hide ${name}` : `Show ${name}`}
            >
              <i className="legend-dot" style={{ background: shopColor(name) }} />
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
            <a className="branch-link" key={branch.id} href={`#/branch/${branch.id}`}>
              <strong>
                <i className="legend-dot" style={{ background: shopColor(branch.shop) }} />
                {branch.shop}
              </strong>
              <small>{branch.address}</small>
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
