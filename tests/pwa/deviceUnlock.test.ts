import { describe, it, expect } from 'vitest';
import {
  confirmWithDeviceLock,
  deviceUnlockAvailable,
} from '../../src/pwa/deviceUnlock';

describe('deviceUnlockAvailable', () => {
  it('is false in Node (no PublicKeyCredential)', () => {
    expect(typeof globalThis.PublicKeyCredential).toBe('undefined');
    expect(deviceUnlockAvailable()).toBe(false);
  });

  it('is true when PublicKeyCredential exists', () => {
    const g = globalThis as typeof globalThis & {
      PublicKeyCredential?: unknown;
    };
    g.PublicKeyCredential = function PublicKeyCredential() {};
    try {
      expect(deviceUnlockAvailable()).toBe(true);
    } finally {
      delete g.PublicKeyCredential;
    }
  });
});

describe('confirmWithDeviceLock', () => {
  it('resolves unavailable when WebAuthn is missing', async () => {
    await expect(confirmWithDeviceLock()).resolves.toBe('unavailable');
  });
});
