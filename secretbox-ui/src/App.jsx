import { lazy, Suspense, useState } from 'react';
import useWorkspace from './hooks/useWorkspace';
import useBranchRoute from './hooks/useBranchRoute';
import useBranches from './hooks/useBranches';
import Topbar from './components/Topbar';
import Overview from './components/Overview';
import Navigation from './components/Navigation';
import SlideTransition from './components/SlideTransition';
import AuthPage from './pages/AuthPage';
import CatalogPage from './pages/CatalogPage';
import AnalyticsPage from './pages/AnalyticsPage';
import ChatPage from './pages/ChatPage';
import BranchPage from './pages/BranchPage';
import './App.css';

// OpenLayers большой, поэтому грузим карту только при открытии вкладки.
const MapPage = lazy(() => import('./pages/MapPage'));

export default function App() {
  const workspace = useWorkspace();
  const branchId = useBranchRoute();
  const { branches, reload: reloadBranches } = useBranches();
  const [mapCity, setMapCity] = useState('astana');
  if (workspace.recovering || (!workspace.token && !workspace.isGuest && !workspace.isCustomer)) return <AuthPage {...workspace} />;

  if (branchId) {
    const branch = branches.find((entry) => entry.id === branchId);
    const showMap = () => {
      if (branch) setMapCity(branch.city);
      workspace.setActiveView('map');
    };
    return (
      <div className="app-shell">
        <Topbar {...workspace} />
        <main className="dashboard">
          <BranchPage branch={branch} onBack={showMap} token={workspace.token} isGuest={workspace.isGuest} />
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Topbar {...workspace} />
      <main className="dashboard">
        {workspace.isGuest && <p className="notice guest-notice" role="status">{workspace.isCustomer ? 'Personal account' : 'Guest mode'} · Saved menus included with this version of SecretBox. Prices may have changed. Editing and team chat require team access.</p>}
        <Overview {...workspace} />
        <Navigation {...workspace} />
        <div className="view-stage">
          <SlideTransition transitionKey={workspace.activeView} index={['catalog', 'map', 'analytics', 'chat'].indexOf(workspace.activeView)}>
            {workspace.activeView === 'catalog' && <CatalogPage {...workspace} />}
            {workspace.activeView === 'analytics' && <AnalyticsPage {...workspace} />}
            {workspace.activeView === 'chat' && <ChatPage {...workspace} />}
            {workspace.activeView === 'map' && (
              <Suspense fallback={<div className="loading-state"><span className="spinner" /> Loading map...</div>}>
                <MapPage branches={branches} shops={workspace.shops} mapCity={mapCity} setMapCity={setMapCity} token={workspace.token} reloadBranches={reloadBranches} />
              </Suspense>
            )}
          </SlideTransition>
        </div>
        <footer className="footer"><span>secretbox<span className="brand-period">.</span></span><span>Made for the love of a good cup.</span></footer>
      </main>
    </div>
  );
}
