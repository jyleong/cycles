import { useEffect } from 'react';
import { Link, useLocation } from 'react-router';
import { DISCLAIMER_COPY } from '../DisclaimerBanner';
import { SiteHeader } from './SiteHeader';

const CARDS = [
  {
    title: 'Today',
    body: 'Log periods, mucus, and how you feel when something happens.',
  },
  {
    title: 'Calendar',
    body: 'See the month of what you logged. Estimates stay labeled as estimates.',
  },
  {
    title: 'Yours',
    body: 'Download JSON and CSV backups. Restore a JSON file from Files on this phone.',
  },
] as const;

const STEP_ITEM =
  'rounded-2xl bg-surface p-5 text-[0.9375rem] leading-relaxed shadow-[var(--shadow-card)]';

export function LandingPage() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash !== '#how') return;
    document.getElementById('how')?.scrollIntoView();
  }, [location.hash]);

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto flex max-w-2xl flex-col gap-10 px-[max(1.25rem,env(safe-area-inset-left))] pt-4 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <SiteHeader />
        <main className="flex flex-col gap-12">
          <section>
            <p className="mb-3 text-sm font-semibold text-muted">
              On your phone · no account
            </p>
            <h1 className="mb-4 max-w-lg text-[1.85rem] leading-tight">
              Your cycle, on this device only.
            </h1>
            <p className="mb-6 max-w-md text-[1.05rem] leading-relaxed text-muted">
              Log periods, mucus, and how you feel. Estimates stay estimates.
              Nothing is uploaded.
            </p>
            <Link
              to="/app"
              className="inline-flex min-h-tap items-center justify-center rounded-2xl bg-accent px-5 font-semibold text-white no-underline"
            >
              Open the tracker — free
            </Link>
            <p className="mt-3 max-w-md text-[0.8125rem] leading-[1.45] text-muted">
              Works offline after the first visit. Add to Home Screen from the
              tracker, not this page.
            </p>
          </section>

          <section
            className="grid gap-4"
            aria-label="Today, Calendar, and Yours"
          >
            {CARDS.map((card) => (
              <article
                key={card.title}
                className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]"
              >
                <h2 className="mb-2 text-lg font-semibold">{card.title}</h2>
                <p className="m-0 text-[0.9375rem] leading-relaxed text-muted">
                  {card.body}
                </p>
              </article>
            ))}
          </section>

          <section id="how" className="scroll-mt-4">
            <h2 className="mb-4 text-xl font-semibold">How it works</h2>
            <ol className="m-0 list-decimal space-y-4 p-0 pl-6">
              <li className={STEP_ITEM}>
                Enter last period start and usual lengths.
              </li>
              <li className={STEP_ITEM}>
                Log when something happens — no daily homework.
              </li>
              <li className={STEP_ITEM}>
                Open the tracker, then <strong>Add to Home Screen</strong>{' '}
                (Safari Share) from there so the icon opens the app.
              </li>
              <li className={STEP_ITEM}>
                <strong>Backup & restore:</strong> Settings → Download JSON,
                then save to <strong>Files</strong>. To restore, pick that file.{' '}
                <strong>
                  Your iPhone will ask for Face ID or your passcode
                </strong>{' '}
                to unlock the phone and Files. The website cannot see that PIN.
              </li>
            </ol>
          </section>

          <section className="rounded-2xl bg-surface p-5 shadow-[var(--shadow-card)]">
            <h2 className="mb-2 text-lg font-semibold">Privacy</h2>
            <p className="mb-4 text-[0.9375rem] leading-relaxed text-muted">
              Logs stay in this browser on this phone. No account, no upload.
            </p>
            <Link
              to="/privacy"
              className="inline-flex min-h-tap items-center font-semibold text-accent no-underline"
            >
              Read the privacy page →
            </Link>
          </section>
        </main>
        <footer>
          <p className="m-0 max-w-xl text-[0.8125rem] leading-[1.45] text-muted">
            {DISCLAIMER_COPY}
          </p>
        </footer>
      </div>
    </div>
  );
}
