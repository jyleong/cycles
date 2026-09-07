import { NavLink } from 'react-router';

const ITEMS = [
  { to: '/today', label: 'Today' },
  { to: '/calendar', label: 'Calendar' },
  { to: '/insights', label: 'Insights' },
  { to: '/settings', label: 'Settings' },
] as const;

export function Nav() {
  return (
    <nav className="app-nav" aria-label="Primary">
      {ITEMS.map((item) => (
        <NavLink key={item.to} to={item.to} className="app-nav__link">
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
