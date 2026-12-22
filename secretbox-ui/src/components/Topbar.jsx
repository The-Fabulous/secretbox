import Brand from './Brand';

export default function Topbar({ displayName, logout, isVisitorGuest, staffScopes, accountSigningOut, accountNotice }) {
  return (
    <header className="topbar">
      <Brand />
      <div className="topbar-right">
        <a className="button button-quiet" href="https://the-fabulous.github.io/secretbox_menus/">Menus</a>
        {staffScopes?.length > 0 && <a className="button button-quiet" href="https://the-fabulous.github.io/secretbox_menus/network-admin.html">Workspace</a>}
        <span className="user-chip"><span className="user-dot" />{displayName || 'Cafe team'}</span>
        {accountNotice && <span role="status">{accountNotice}</span>}
        <button className="button button-quiet sign-out" onClick={logout} disabled={accountSigningOut}>{isVisitorGuest ? 'Sign in' : 'Sign out'} <span aria-hidden="true">↗</span></button>
      </div>
    </header>
  );
}
