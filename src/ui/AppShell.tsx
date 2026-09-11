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
    <div className="flex h-dvh flex-col bg-bg">
      <main className="min-h-0 flex-1 overflow-auto pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-4 pl-[max(1rem,env(safe-area-inset-left))]">
        <UpcomingBanner lines={lines} />
        <Outlet />
      </main>
      <Nav />
    </div>
  );
}
