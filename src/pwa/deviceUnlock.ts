export function deviceUnlockAvailable(): boolean {
  return (
    typeof (globalThis as { PublicKeyCredential?: unknown }).PublicKeyCredential !==
    'undefined'
  );
}

/** Resolves true if user verified, false if skipped/unavailable, throws if user cancels when required. */
export async function confirmWithDeviceLock(): Promise<'verified' | 'unavailable'> {
  if (!deviceUnlockAvailable()) return 'unavailable';
  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);
    await navigator.credentials.get({
      publicKey: {
        challenge,
        timeout: 60_000,
        userVerification: 'required',
      },
    });
    return 'verified';
  } catch (err) {
    if (isUserCancel(err)) throw err;
    return 'unavailable';
  }
}

function isUserCancel(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  if (err.name === 'AbortError') return true;
  return /cancel/i.test(`${err.name} ${err.message}`);
}
