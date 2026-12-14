import { useMemo } from 'react';
import BranchMap from '../components/BranchMap';
import { cityLabel } from '../hooks/useBranches';

export default function MapPage({ shops, branches: allBranches, mapCity, setMapCity }) {
  const cities = useMemo(() => [...new Set(allBranches.map((branch) => branch.city))], [allBranches]);
  // Показываем только кофейни, которые есть на сайте.
  const branches = useMemo(
    () => allBranches.filter((branch) => branch.city === mapCity && shops.includes(branch.shop)),
    [allBranches, shops, mapCity],
  );
  const missing = shops.filter((shop) => !branches.some((branch) => branch.shop === shop));

  return (
    <section className="content-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">FIND A CUP</p>
          <h2>Cafe map</h2>
          <p className="panel-description">Pick a marker or an address to open the branch page.</p>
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
      <div className="map-layout">
        <aside className="branch-list">
          <p className="section-label">BRANCHES <span>{branches.length}</span></p>
          {branches.map((branch) => (
            <a className="branch-link" key={branch.id} href={`#/branch/${branch.id}`}>
              <strong>{branch.shop}</strong>
              <small>{branch.address}</small>
            </a>
          ))}
          {missing.length > 0 && <p className="empty-note">No address added yet: {missing.join(', ')}</p>}
        </aside>
        {branches.length
          ? <BranchMap branches={branches} />
          : <p className="empty-note">No branches to show in this city.</p>}
      </div>
    </section>
  );
}
