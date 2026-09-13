import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router';
import './index.css';
import TrackerApp from './App.tsx';
import { readStandaloneDisplay } from './pwa/installHint';
import { legacyToAppHref } from './pwa/lastPath';
import { DbProvider } from './ui/DbProvider';
import { LandingPage } from './ui/site/LandingPage';
import { PrivacyPage } from './ui/site/PrivacyPage';

function StandaloneToApp() {
  if (readStandaloneDisplay()) {
    return <Navigate to="/app" replace />;
  }
  return <Outlet />;
}

function LegacyToApp() {
  const { pathname, search } = useLocation();
  return <Navigate to={legacyToAppHref(pathname, search)} replace />;
}

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element #root not found');
}

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<StandaloneToApp />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Route>
        <Route path="/app/*" element={
          <DbProvider>
            <TrackerApp />
          </DbProvider>
        } />
        {/* legacy */}
        <Route path="/today" element={<LegacyToApp />} />
        <Route path="/calendar" element={<LegacyToApp />} />
        <Route path="/insights" element={<LegacyToApp />} />
        <Route path="/settings" element={<LegacyToApp />} />
        <Route path="/onboarding" element={<LegacyToApp />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
