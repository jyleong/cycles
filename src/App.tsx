import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppShell } from './ui/AppShell';
import { DisclaimerBanner } from './ui/DisclaimerBanner';
import { useDb } from './ui/DbProvider';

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

function OnboardingPlaceholder() {
  return (
    <main className="page">
      <h1>Onboarding</h1>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/onboarding" element={<OnboardingPlaceholder />} />
        <Route element={<AppShell />}>
          <Route path="/today" element={<Placeholder title="Today" />} />
          <Route path="/calendar" element={<Placeholder title="Calendar" />} />
          <Route path="/insights" element={<Placeholder title="Insights" disclaimer />} />
          <Route path="/settings" element={<Placeholder title="Settings" disclaimer />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
