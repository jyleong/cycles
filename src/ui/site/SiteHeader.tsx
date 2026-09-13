import { Link } from 'react-router';

const navLink =
  'inline-flex min-h-tap items-center text-sm font-semibold text-ink no-underline';

export function SiteHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <Link
        to="/"
        className="inline-flex min-h-tap items-center text-lg font-semibold tracking-tight text-ink no-underline"
      >
        Cycles
      </Link>
      <nav
        className="flex flex-wrap items-center gap-x-3 gap-y-2"
        aria-label="Site"
      >
        <Link to={{ pathname: '/', hash: 'how' }} className={navLink}>
          How it works
        </Link>
        <Link to="/privacy" className={navLink}>
          Privacy
        </Link>
        <Link
          to="/app"
          className="inline-flex min-h-tap items-center justify-center rounded-2xl bg-accent px-4 font-semibold text-white no-underline"
        >
          Open the tracker
        </Link>
      </nav>
    </header>
  );
}
