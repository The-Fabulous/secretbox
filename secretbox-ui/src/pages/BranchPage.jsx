import { useEffect, useMemo, useState } from 'react';
import { api, authConfig } from '../api';
import { CATEGORIES, categorize, getCategory } from '../categories';
import { cityLabel } from '../hooks/useBranches';
import { guestMenus } from '../guest';
import { formatDate } from '../utils/format';
import { display } from '../utils/branchHours';
import { branchMenuUrl } from '../utils/branchMenuUrl';
import { shopColor } from '../shopColors';

export default function BranchPage(props) {
  return <BranchMenu key={props.branch?.id || 'missing'} {...props} />;
}

function BranchMenu({ branch, onBack, token, isGuest }) {
  const guestMenu = isGuest && branch ? guestMenus[branch.shop] : null;
  const menusLink = branchMenuUrl(branch);
  const isRussian = navigator.language.toLowerCase().startsWith('ru');
  const [remote, setRemote] = useState({
    items: [],
    updatedAt: '',
    loading: !isGuest,
    error: '',
  });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  useEffect(() => {
    if (!branch || isGuest) return undefined;
    let cancelled = false;
    api.get(`/menu/${encodeURIComponent(branch.shop)}`, authConfig(token))
      .then(({ data }) => {
        if (cancelled) return;
        setRemote({
          items: data.items || [],
          updatedAt: data.updated_at || '',
          loading: false,
          error: '',
        });
      })
      .catch(() => {
        if (cancelled) return;
        setRemote((previous) => ({
          ...previous,
          loading: false,
          error: 'This cafe menu could not be loaded. Please try again.',
        }));
      });
    return () => { cancelled = true; };
  }, [branch, isGuest, token]);

  const items = useMemo(
    () => (isGuest ? (guestMenu?.items || []) : remote.items),
    [isGuest, guestMenu, remote.items],
  );
  const updatedAt = isGuest ? (guestMenu?.updated_at || '') : remote.updatedAt;
  const loading = isGuest ? false : remote.loading;
  const error = isGuest
    ? (branch && !guestMenu ? 'This cafe menu is not available.' : '')
    : remote.error;

  const categorized = useMemo(
    () => items.map((item) => ({ ...item, category: categorize(item.name) })),
    [items],
  );
  const categoryCounts = useMemo(() => {
    const counts = {};
    categorized.forEach((item) => { counts[item.category] = (counts[item.category] || 0) + 1; });
    return counts;
  }, [categorized]);
  const availableCategories = CATEGORIES.filter((entry) => categoryCounts[entry.id]);
  const activeCategory = category === 'all' || categoryCounts[category] ? category : 'all';
  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return categorized.filter((item) => (
      (activeCategory === 'all' || item.category === activeCategory)
      && item.name.toLocaleLowerCase().includes(query)
    ));
  }, [categorized, activeCategory, search]);

  return (
    <section className="content-panel">
      <a className="button button-quiet" href="#/" onClick={onBack}>← Back to map</a>
      {branch ? (
        <>
          <div className="panel-heading branch-heading">
            <div>
              <p className="eyebrow">{branch.city && cityLabel(branch.city).toUpperCase()}</p>
              <h2>
                <i className="legend-dot" style={{ background: shopColor(branch.shop), marginRight: 8 }} />
                {branch.shop}
              </h2>
              <p className="panel-description">{branch.address}</p>
              <p className="panel-description">{display(branch, isRussian ? 'ru' : 'en')}</p>
            </div>
            <span className="live-badge"><span /> BRANCH MENU</span>
          </div>

          {menusLink && (
            <div className="branch-menu-cta">
              <strong>{isRussian ? 'Перейти к меню филиала?' : 'Open this branch’s menu?'}</strong>
              <a className="button button-primary" href={menusLink}>
                {isRussian ? 'Перейти в меню' : 'Open in SecretBox Menus'} <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}

          <div className="menu-toolbar">
            <div>
              <h3>Menu</h3>
              <p>
                {visibleItems.length === items.length ? `${items.length} drinks` : `${visibleItems.length} of ${items.length} drinks`}
                <span className="small-divider">·</span> Updated {formatDate(updatedAt)}
              </p>
            </div>
            <label className="search-field">
              <span aria-hidden="true">⌕</span>
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Find a drink"
                aria-label="Search drinks"
              />
            </label>
          </div>

          {error && <p className="notice notice-error" role="alert">{error}</p>}

          {!loading && availableCategories.length > 0 && (
            <div className="category-bar" role="group" aria-label="Filter drinks by category">
              <button
                type="button"
                className={activeCategory === 'all' ? 'category-chip active' : 'category-chip'}
                aria-pressed={activeCategory === 'all'}
                onClick={() => setCategory('all')}
              >
                All <span className="chip-count">{items.length}</span>
              </button>
              {availableCategories.map((entry) => (
                <button
                  type="button"
                  key={entry.id}
                  className={activeCategory === entry.id ? 'category-chip active' : 'category-chip'}
                  style={{ '--chip-color': entry.color }}
                  aria-pressed={activeCategory === entry.id}
                  onClick={() => setCategory(entry.id)}
                >
                  <span className="chip-dot" />{entry.label} <span className="chip-count">{categoryCounts[entry.id]}</span>
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="loading-state"><span className="spinner" /> Loading menu...</div>
          ) : (
            <div className="table-wrap">
              <table className="menu-table">
                <thead>
                  <tr>
                    <th>DRINK</th>
                    <th className="col-category">CATEGORY</th>
                    <th>VOLUME</th>
                    <th className="price-heading">PRICE</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.map((item, index) => {
                    const itemCategory = getCategory(item.category);
                    return (
                      <tr key={`${item.name}-${item.size_ml}-${index}`}>
                        <td><span className="drink-dot" style={{ background: itemCategory.color }} />{item.name}</td>
                        <td className="col-category"><span className="category-tag" style={{ '--chip-color': itemCategory.color, '--chip-bg': itemCategory.bg }}>{itemCategory.label}</span></td>
                        <td>{item.size_ml ? <span className="volume-pill">{item.size_ml} ml</span> : <span className="volume-missing">Not listed</span>}</td>
                        <td className="price-cell">{Number(item.price).toLocaleString()} <span>₸</span></td>
                      </tr>
                    );
                  })}
                  {!visibleItems.length && !loading && (
                    <tr><td className="empty-row" colSpan="4">
                      {items.length ? 'No drinks match your search.' : 'This menu does not have any drinks yet.'}
                    </td></tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state"><h3>Branch not found</h3></div>
      )}
    </section>
  );
}
