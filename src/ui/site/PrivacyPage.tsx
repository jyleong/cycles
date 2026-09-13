import { Link } from 'react-router';
import { DISCLAIMER_COPY } from '../DisclaimerBanner';
import { SiteHeader } from './SiteHeader';

const FACT =
  'm-0 text-[0.9375rem] leading-relaxed text-muted';

export function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto flex max-w-2xl flex-col gap-10 px-[max(1.25rem,env(safe-area-inset-left))] pt-4 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <SiteHeader />
        <main className="flex flex-col gap-8">
          <section className="flex flex-col gap-4">
            <h1 className="m-0 text-[1.85rem] leading-tight">Privacy</h1>
            <p className={FACT}>
              Your cycle, mucus, intercourse, notes, and backups are stored{' '}
              <strong className="font-semibold text-ink">
                only in this browser on this phone
              </strong>{' '}
              (IndexedDB).
            </p>
            <p className={FACT}>
              No email, no account, no analytics, no ads, no server of yours
              receiving health data.
            </p>
            <p className={FACT}>
              We cannot give anyone your data: we do not have it.
            </p>
            <p className={FACT}>
              Add to Home Screen still uses this same origin; data stays in that
              site’s storage.
            </p>
            <p className={FACT}>
              <strong className="font-semibold text-ink">Restore:</strong>{' '}
              choosing a JSON file uses the iOS Files sheet. Unlocking the
              iPhone / Files uses{' '}
              <strong className="font-semibold text-ink">
                Face ID or your device passcode
              </strong>
              . That prompt is Apple’s, not ours. We never receive the PIN.
            </p>
            <p className={FACT}>
              Clearing website data or using a new domain empties the tracker
              unless you restored a JSON file.
            </p>
            <p className={FACT}>{DISCLAIMER_COPY}</p>
          </section>
          <Link
            to="/app"
            className="inline-flex min-h-tap w-fit items-center justify-center rounded-2xl bg-accent px-5 font-semibold text-white no-underline"
          >
            Open the tracker
          </Link>
        </main>
      </div>
    </div>
  );
}
