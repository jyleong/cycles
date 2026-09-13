import { describe, it, expect } from 'vitest';
import {
  isStandaloneDisplay,
  shouldShowInstallHelp,
} from '../../src/pwa/installHint';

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

describe('isStandaloneDisplay', () => {
  it('is true for CSS display-mode standalone', () => {
    expect(isStandaloneDisplay(true, false)).toBe(true);
    expect(isStandaloneDisplay(true, undefined)).toBe(true);
  });

  it('is true for iOS navigator.standalone', () => {
    expect(isStandaloneDisplay(false, true)).toBe(true);
  });

  it('is false in a normal browser tab', () => {
    expect(isStandaloneDisplay(false, false)).toBe(false);
    expect(isStandaloneDisplay(false, undefined)).toBe(false);
  });
});
