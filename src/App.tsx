import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { readLastPath, writeLastPath } from './pwa/lastPath';
import { AppShell } from './ui/AppShell';
import { DisclaimerBanner } from './ui/DisclaimerBanner';
import { useDb } from './ui/DbProvider';
import { OnboardingPage } from './ui/onboarding/OnboardingPage';
import { CalendarPage } from './ui/calendar/CalendarPage';
import { InstallHelp } from './ui/settings/InstallHelp';
import { SettingsPage } from './ui/settings/SettingsPage';
import { TodayPage } from './ui/today/TodayPage';

function RootRedirect() {
  const onboarded = useDb().getMeta().lastPeriodOnboarding != null;
  return <Navigate to={onboarded ? readLastPath() : '/onboarding'} replace />;
}

function LastPathTracker() {
  const location = useLocation();
  useEffect(() => {
    writeLastPath(location.pathname, location.search);
  }, [location.pathname, location.search]);
  return null;
}

function Placeholder({ title, disclaimer = false }: { title: string; disclaimer?: boolean }) {
  return (
    <>
      <h1>{title}</h1>
      {disclaimer ? <DisclaimerBanner /> : null}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LastPathTracker />
      <InstallHelp />
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route element={<AppShell />}>
          <Route path="/today" element={<TodayPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/insights" element={<Placeholder title="Insights" disclaimer />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
