import { useState } from 'react';
import {
  isStandaloneDisplay,
  markInstallHelpSeen,
  readInstallHelpSeen,
  shouldShowInstallHelp,
} from '../../pwa/installHint';

function currentStandalone(): boolean {
  return isStandaloneDisplay(
    window.matchMedia('(display-mode: standalone)').matches,
    'standalone' in navigator
      ? Boolean((navigator as { standalone?: boolean }).standalone)
      : undefined,
  );
}

export function InstallHelp() {
  const [open, setOpen] = useState(() =>
    shouldShowInstallHelp({
      standalone: currentStandalone(),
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
      className="install-help"
      role="dialog"
      aria-labelledby="install-help-title"
      aria-describedby="install-help-copy"
    >
      <h2 id="install-help-title">Add to Home Screen</h2>
      <p id="install-help-copy">
        In Safari, tap Share, then Add to Home Screen. The tracker stays on this
        device and works offline after the first load.
      </p>
      <button type="button" onClick={dismiss}>
        Got it
      </button>
    </div>
  );
}
