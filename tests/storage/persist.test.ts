import { describe, it, expect } from 'vitest';
import { loadDbBytes, saveDbBytes } from '../../src/storage/persist';

describe('persist (Node)', () => {
  it('skips IndexedDB: load returns null and save does not throw', async () => {
    expect(typeof indexedDB).toBe('undefined');
    expect(await loadDbBytes()).toBeNull();
    await expect(saveDbBytes(new Uint8Array([1, 2, 3]))).resolves.toBeUndefined();
  });
});
