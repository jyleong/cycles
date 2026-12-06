import type { CycleRepo } from '../storage/repo';

export const ENCRYPTED_BACKUP_FORMAT = 'cycle-tracker-backup-encrypted';
export const BACKUP_VERSION = 1;
export const DECRYPT_FAILED = 'Decryption failed. Wrong password or corrupted file.';

const PBKDF2_ITERATIONS = 100_000;
const SALT_BYTES = 32;
const IV_BYTES = 12;

export type BackupPayload = CycleRepo['exportAll'] extends () => infer R ? R : never;

export type EncryptedBackupFile = {
  format: 'cycle-tracker-backup-encrypted';
  version: 1;
  exportedAt: string;
  encryption: {
    algorithm: 'aes-gcm';
    salt: string;
    iv: string;
  };
  ciphertext: string;
};

export async function encryptBackup(data: BackupPayload, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveKey(password, salt, ['encrypt']);
  const plaintext = new TextEncoder().encode(
    JSON.stringify({ meta: data.meta, days: data.days, tags: data.tags }),
  );
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  const envelope: EncryptedBackupFile = {
    format: ENCRYPTED_BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    encryption: {
      algorithm: 'aes-gcm',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
    },
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
  };
  return JSON.stringify(envelope, null, 2);
}

export async function decryptBackup(json: string, password: string): Promise<BackupPayload> {
  const envelope = readEncryptedEnvelope(json);
  try {
    const salt = base64ToBytes(envelope.encryption.salt);
    const iv = base64ToBytes(envelope.encryption.iv);
    const ciphertext = base64ToBytes(envelope.ciphertext);
    if (salt.byteLength !== SALT_BYTES || iv.byteLength !== IV_BYTES) {
      throw new Error(DECRYPT_FAILED);
    }
    const key = await deriveKey(password, salt, ['decrypt']);
    const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
    const parsed: unknown = JSON.parse(new TextDecoder().decode(plaintext));
    if (
      !isRecord(parsed) ||
      !isRecord(parsed.meta) ||
      !Array.isArray(parsed.days) ||
      !Array.isArray(parsed.tags)
    ) {
      throw new Error(DECRYPT_FAILED);
    }
    return {
      meta: parsed.meta as BackupPayload['meta'],
      days: parsed.days as BackupPayload['days'],
      tags: parsed.tags as BackupPayload['tags'],
    };
  } catch (err) {
    if (err instanceof Error && err.message === DECRYPT_FAILED) throw err;
    throw new Error(DECRYPT_FAILED);
  }
}

export function readEncryptedEnvelope(json: string): EncryptedBackupFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('Invalid backup JSON');
  }
  if (!isRecord(parsed) || parsed.format !== ENCRYPTED_BACKUP_FORMAT) {
    throw new Error('Unsupported backup format');
  }
  if (parsed.version !== BACKUP_VERSION) {
    throw new Error('Unsupported backup version');
  }
  const encryption = parsed.encryption;
  if (
    !isRecord(encryption) ||
    encryption.algorithm !== 'aes-gcm' ||
    typeof encryption.salt !== 'string' ||
    typeof encryption.iv !== 'string' ||
    typeof parsed.ciphertext !== 'string'
  ) {
    throw new Error('Invalid backup JSON');
  }
  return parsed as EncryptedBackupFile;
}

async function deriveKey(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  usages: KeyUsage[],
): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    usages,
  );
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array<ArrayBuffer> {
  const binary = atob(value);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
