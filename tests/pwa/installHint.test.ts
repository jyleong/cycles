import { describe, it, expect } from 'vitest';
import { shouldShowInstallHelp } from '../../src/pwa/installHint';

describe('shouldShowInstallHelp', () => {
  it('shows once when the display mode is not standalone', () => {
    expect(shouldShowInstallHelp({ standalone: false, seen: false })).toBe(true);
  });

  it('does not show after the localStorage flag is set', () => {
    expect(shouldShowInstallHelp({ standalone: false, seen: true })).toBe(false);
  });

  it('does not show in standalone (Add to Home Screen)', () => {
    expect(shouldShowInstallHelp({ standalone: true, seen: false })).toBe(false);
    expect(shouldShowInstallHelp({ standalone: true, seen: true })).toBe(false);
  });
});
