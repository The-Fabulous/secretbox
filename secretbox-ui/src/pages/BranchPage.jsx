import { cityLabel } from '../hooks/useBranches';

// Пока пустая личная страница филиала.
export default function BranchPage({ branch, onBack }) {
  return (
    <section className="content-panel">
      <a className="button button-quiet" href="#/" onClick={onBack}>← Back to map</a>
      {branch ? (
        <>
          <div className="panel-heading branch-heading">
            <div>
              <p className="eyebrow">{branch.city && cityLabel(branch.city).toUpperCase()}</p>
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
