import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router';
import { readLastPath, writeLastPath } from './pwa/lastPath';
import { AppShell } from './ui/AppShell';
import { useApp } from './ui/DbProvider';
import { OnboardingPage } from './ui/onboarding/OnboardingPage';
import { CalendarPage } from './ui/calendar/CalendarPage';
import { InsightsPage } from './ui/insights/InsightsPage';
import { InstallHelp } from './ui/settings/InstallHelp';
import { SettingsPage } from './ui/settings/SettingsPage';
import { TodayPage } from './ui/today/TodayPage';

function RootRedirect() {
  const onboarded = useApp().isOnboarded();
  return <Navigate to={onboarded ? readLastPath() : '/app/onboarding'} replace />;
}

function RequireOnboarded() {
  const onboarded = useApp().isOnboarded();
  if (!onboarded) return <Navigate to="/app/onboarding" replace />;
  return <AppShell />;
}

function LastPathTracker() {
  const location = useLocation();
  useEffect(() => {
    writeLastPath(location.pathname, location.search);
  }, [location.pathname, location.search]);
  return null;
}

export default function TrackerApp() {
  return (
    <>
      <LastPathTracker />
      <InstallHelp />
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/onboarding" element={<OnboardingPage />} />
        <Route element={<RequireOnboarded />}>
          <Route path="/today" element={<TodayPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </>
  );
}
