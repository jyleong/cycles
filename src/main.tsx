import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import './index.css';
import TrackerApp from './App.tsx';
import { DbProvider } from './ui/DbProvider';
import { LandingPage } from './ui/site/LandingPage';
import { PrivacyPage } from './ui/site/PrivacyPage';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element #root not found');
}

createRoot(root).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/app/*" element={
          <DbProvider>
            <TrackerApp />
          </DbProvider>
        } />
        {/* legacy */}
        <Route path="/today" element={<Navigate to="/app/today" replace />} />
        <Route path="/calendar" element={<Navigate to="/app/calendar" replace />} />
        <Route path="/insights" element={<Navigate to="/app/insights" replace />} />
        <Route path="/settings" element={<Navigate to="/app/settings" replace />} />
        <Route path="/onboarding" element={<Navigate to="/app/onboarding" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
