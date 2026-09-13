import { useState } from 'react';
import {
  markInstallHelpSeen,
  readInstallHelpSeen,
  readStandaloneDisplay,
  shouldShowInstallHelp,
} from '../../pwa/installHint';

export function InstallHelp() {
  const [open, setOpen] = useState(() =>
    shouldShowInstallHelp({
      standalone: readStandaloneDisplay(),
      seen: readInstallHelpSeen(),
    }),
  );

  function dismiss() {
    markInstallHelpSeen();
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-20 max-w-md rounded-2xl border border-border bg-surface p-4 shadow-[0_8px_24px_rgba(26,35,34,0.12)]"
      role="dialog"
      aria-labelledby="install-help-title"
      aria-describedby="install-help-copy"
    >
      <h2 id="install-help-title" className="mb-2 text-lg font-semibold">
        Add to Home Screen
      </h2>
      <p id="install-help-copy" className="mb-4 text-[0.9375rem] text-muted">
        In Safari, tap Share, then Add to Home Screen. The tracker stays on this
        device and works offline after the first load.
      </p>
      <button
        type="button"
        className="min-h-tap rounded-lg bg-accent px-4 font-semibold text-white"
        onClick={dismiss}
      >
        Got it
      </button>
    </div>
  );
}
