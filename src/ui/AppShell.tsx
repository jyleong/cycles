import { Outlet } from 'react-router';
import { Nav } from './Nav';

export function AppShell() {
  return (
    <div className="app-shell">
      <main className="app-shell__main">
        <Outlet />
      </main>
      <Nav />
    </div>
  );
}
