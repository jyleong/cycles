export const INSTALL_HELP_FLAG = 'cycle-tracker.install-help-seen';

export function shouldShowInstallHelp(opts: {
  standalone: boolean;
  seen: boolean;
}): boolean {
  return !opts.standalone && !opts.seen;
}

export function isStandaloneDisplay(
  displayModeStandalone: boolean,
  iosStandalone: boolean | undefined,
): boolean {
  return displayModeStandalone || iosStandalone === true;
}

export function readInstallHelpSeen(): boolean {
  try {
    return localStorage.getItem(INSTALL_HELP_FLAG) === '1';
  } catch {
    return false;
  }
}

export function markInstallHelpSeen(): void {
  try {
    localStorage.setItem(INSTALL_HELP_FLAG, '1');
  } catch {
    // private mode / quota
  }
}
