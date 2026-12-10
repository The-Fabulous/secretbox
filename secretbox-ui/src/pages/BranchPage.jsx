import { CITIES } from '../data/branches';

// Пока пустая личная страница филиала.
export default function BranchPage({ branch, onBack }) {
  const city = CITIES.find((entry) => entry.id === branch?.city);

  return (
    <section className="content-panel">
      <a className="button button-quiet" href="#/" onClick={onBack}>← Back to map</a>
      {branch ? (
        <>
          <div className="panel-heading branch-heading">
            <div>
              <p className="eyebrow">{city?.label.toUpperCase()}</p>
              <h2>{branch.shop}</h2>
              <p className="panel-description">{branch.address}</p>
            </div>
          </div>
          <div className="empty-state"><span>☕</span><h3>This page is empty for now</h3><p>Branch details will appear here.</p></div>
        </>
      ) : (
        <div className="empty-state"><h3>Branch not found</h3></div>
      )}
    </section>
  );
}
