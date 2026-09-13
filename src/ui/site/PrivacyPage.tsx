import { SiteHeader } from './SiteHeader';

export function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-bg text-ink">
      <div className="mx-auto flex max-w-2xl flex-col gap-10 px-[max(1.25rem,env(safe-area-inset-left))] pt-4 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <SiteHeader />
        <main>
          <h1>Privacy</h1>
        </main>
      </div>
    </div>
  );
}
