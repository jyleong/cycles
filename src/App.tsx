import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppShell } from './ui/AppShell';
import { DisclaimerBanner } from './ui/DisclaimerBanner';
import { useDb } from './ui/DbProvider';
import { OnboardingPage } from './ui/onboarding/OnboardingPage';
import { CalendarPage } from './ui/calendar/CalendarPage';
import { SettingsPage } from './ui/settings/SettingsPage';
import { TodayPage } from './ui/today/TodayPage';

function RootRedirect() {
  const onboarded = useDb().getMeta().lastPeriodOnboarding != null;
  return <Navigate to={onboarded ? '/today' : '/onboarding'} replace />;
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
