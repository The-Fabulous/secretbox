import { useMemo, useState } from 'react';
import { filterComparisonRows } from '../utils/compareMenus';

export default function AnalyticsPage({ analytics, analyticsError, analyticsLoading, analyticsColumns }) {
  const [spreadSort, setSpreadSort] = useState('none');
  const [search, setSearch] = useState('');
  const sortedAnalytics = useMemo(() => {
    const filteredAnalytics = filterComparisonRows(analytics, search);
    if (spreadSort === 'none') return filteredAnalytics;
    const direction = spreadSort === 'ascending' ? 1 : -1;
    return [...filteredAnalytics].sort((a, b) => (Number(a['Разброс']) - Number(b['Разброс'])) * direction);
  }, [analytics, search, spreadSort]);

  return (
    <section className="content-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">COMPARE THE POUR</p>
          <h2>Price comparison</h2>
          <p className="panel-description">See how listed prices compare for the same drink and size.</p>
        </div>
        <span className="comparison-count" role="status">
          {sortedAnalytics.length === analytics.length
            ? `${analytics.length} matched drinks`
            : `${sortedAnalytics.length} of ${analytics.length} matched drinks`}
        </span>
      </div>
      <div className="menu-toolbar comparison-toolbar">
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Find a drink"
            aria-label="Search compared drinks"
          />
        </label>
      </div>
      {analyticsError && <p className="notice notice-error">{analyticsError}</p>}
      {analyticsLoading ? (
        <div className="loading-state"><span className="spinner" /> Comparing cafe menus...</div>
      ) : sortedAnalytics.length ? (
        <div className="table-wrap">
          <table className="menu-table analytics-table">
            <thead><tr>{analyticsColumns.map((column) => (
              <th key={column} aria-sort={column === 'Разброс' ? spreadSort : undefined}>
                {column === 'Разброс' ? (
                  <button
                    type="button"
                    className="sort-button"
                    onClick={() => setSpreadSort((current) => current === 'ascending' ? 'descending' : 'ascending')}
                  >
                    {column} <span className="sort-arrow" aria-hidden="true">{spreadSort === 'ascending' ? '↑' : spreadSort === 'descending' ? '↓' : '↕'}</span>
                  </button>
                ) : column}
              </th>
            ))}</tr></thead>
            <tbody>{sortedAnalytics.map((row, index) => (
              <tr key={`${row['Напиток']}-${row['Объём']}-${index}`}>
                {analyticsColumns.map((column) => (
                  <td key={column}>{row[column] ?? '—'}{column === 'Разброс' ? ' ₸' : ''}</td>
                ))}
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : !analyticsError && (
        analytics.length ? (
          <div className="empty-state"><span aria-hidden="true">⌕</span><h3>No drinks match your search</h3><p>Try another drink name or clear the search.</p></div>
        ) : (
          <div className="empty-state"><span>☕</span><h3>More menus, better comparisons</h3><p>Matching drinks from at least two cafes will appear here.</p></div>
        )
      )}
      <p className="volume-note"><span aria-hidden="true">ⓘ</span> Only exact drink-name and volume matches are compared.</p>
    </section>
  );
}
