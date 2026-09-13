import { NavLink } from 'react-router';

const ITEMS = [
  { to: '/app/today', label: 'Today' },
  { to: '/app/calendar', label: 'Calendar' },
  { to: '/app/insights', label: 'Insights' },
  { to: '/app/settings', label: 'Settings' },
] as const;

export function Nav() {
  return (
    <nav
      className="grid grid-cols-4 border-t border-border bg-surface pb-[max(8px,env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]"
      aria-label="Primary"
    >
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            [
              'flex min-h-tap items-center justify-center px-1 py-2 text-center text-[0.8125rem] font-semibold no-underline',
              isActive ? 'text-accent' : 'text-muted',
            ].join(' ')
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
