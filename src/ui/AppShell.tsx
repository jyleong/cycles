import { useSyncExternalStore } from 'react';
import { Outlet, useLocation } from 'react-router';
import { useApp } from './DbProvider';
import { Nav } from './Nav';
import { UpcomingBanner } from './reminders/UpcomingBanner';
import {
  remindersVersion,
  subscribeReminders,
} from './reminders/remindersVersion';

export function AppShell() {
  const app = useApp();
  useLocation();
  useSyncExternalStore(subscribeReminders, remindersVersion, remindersVersion);
  const lines = app.getReminderLines();

  return (
    <div className="app-shell">
      <main className="app-shell__main">
        <UpcomingBanner lines={lines} />
        <Outlet />
      </main>
      <Nav />
    </div>
  );
}
