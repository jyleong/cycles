# Encrypted JSON backup — design

**Status:** Draft for approval
**Date:** 2026-12-05
**Audience:** Builder implementing the change. Primary user is the person who already uses this private cycle-tracker PWA.

## Intent

JSON backup is the full copy of cycle data (flow, mucus, intercourse, symptoms, notes, tags, settings). Today `serializeBackup` writes that copy as plain JSON, and Settings downloads it as `cycle-tracker-backup.json`. The file is then meant to live in the iPhone Files app, which can sync or be shared. A plain file is readable by anyone who gets it.

The backup file should be useless without a password the user chooses at export time. The app stays what it is: no account, no server, no analytics. Encryption happens in the browser with Web Crypto. CSV and PDF stay plain clinician exports. They are not the backup.

## Goals

- Every new JSON backup is password-encrypted. The on-disk format is only `cycle-tracker-backup-encrypted`.
- Restore asks for that password and refuses the file if decryption fails.
- Password and confirmation must match exactly. No strength, length, or complexity rules.
- The password exists only in memory for that export or import. It is never written to the database, `localStorage`, `sessionStorage`, IndexedDB, or the file.
- A wrong password and a corrupted file show the same message: `Decryption failed. Wrong password or corrupted file.` The app does not retry decryption on its own.

## Non-goals

- Encrypting CSV or PDF.
- A password hint, recovery flow, or key escrow.
- Device PIN / Face ID as a substitute for the backup password. The existing restore confirm and device-unlock step stay as they are, after a successful decrypt.
- Importing Clue or any other app's export.
- Changing cycle math, predictions, or the SQLite schema.
- A background worker for key derivation.

## Anti-goals

- Shipping a plaintext JSON backup path "just in case." Old `cycle-tracker-backup` files are unsupported.
- Guessing which failure happened. Do not tell the user "wrong password" as distinct from "corrupted file."
- Trimming, lowercasing, or Unicode-normalizing the password. Exact string match only.
- Storing KDF parameters in a way that lets one backup silently use a weaker count than the others. Version 1 hardcodes them.

## Constraints

- Private PWA. TypeScript, React, Vite. Data stays in sql.js → IndexedDB.
- Target browser is iPhone Safari, including the installed PWA. `crypto.subtle` is available in that secure context. Node test runs also have Web Crypto.
- No new dependency. Use `crypto.subtle` only.
- Detection is the `format` field inside the JSON. Keep the `.json` extension and the download name `cycle-tracker-backup.json`. Do not branch on the filename.
- File picker `accept` stays `application/json,.json`.

## Approaches

### 1. Password + Web Crypto (chosen)

Settings asks for a password. The app derives an AES-GCM key with PBKDF2 and encrypts the backup body. The downloaded file is the envelope below. Restore reads `format`, then asks for the password.

Fits the product: the file can leave the phone, the app never sees a server, and Safari already has the primitives. No new library.

### 2. App-held key in IndexedDB

Encrypt the file with a random key stored next to the database. No password prompt. Rejected: the usual reason to keep a backup is that the browser data is gone. A key that dies with IndexedDB makes that backup unrestorable. Also fails the decision that a password gates the file.

### 3. Third-party crypto (libsodium, noble, age)

Same password model, extra code in the bundle. Rejected: Web Crypto already covers PBKDF2 and AES-GCM, and the repo has no crypto dependency. A library would not change the envelope or the UI.

## Decisions already made

These are the user's calls. Do not reopen them in the plan.

| Topic | Decision |
| --- | --- |
| Algorithm | PBKDF2-SHA-256, 100,000 iterations, 32-byte salt. AES-GCM, 256-bit key, 12-byte IV. Fresh salt and IV on every export via `crypto.getRandomValues`. |
| Envelope | See below. `version` is `1`. |
| Password rules | The two export fields must be equal. Nothing else. Empty is allowed if both are empty. |
| Import failure | Exact string `Decryption failed. Wrong password or corrupted file.` No automatic retry. |
| Which files restore | Only `format === "cycle-tracker-backup-encrypted"`. A current plaintext backup fails with the existing unsupported-format error. No migrator. |
| Password lifetime | Memory only, for the operation in progress. |
| Extension | Stay `.json`. Format field decides encrypt vs reject. |

### Envelope

Pretty-printed JSON (`JSON.stringify(envelope, null, 2)`):

```json
{
  "format": "cycle-tracker-backup-encrypted",
  "version": 1,
  "exportedAt": "2026-12-05T12:00:00.000Z",
  "encryption": {
    "algorithm": "aes-gcm",
    "salt": "<standard base64>",
    "iv": "<standard base64>"
  },
  "ciphertext": "<standard base64>"
}
```

Version 1 does not store KDF name or iteration count. Those are fixed in code for this version. A later change of iterations or algorithm bumps `version`.

`exportedAt` is outside the ciphertext. It is not secret. It is also not authenticated. Tampering with it must not crash restore; it must not be treated as part of the health data.

Salt, IV, and ciphertext use standard base64 with padding, not base64url.

### Plaintext inside the ciphertext

UTF-8 JSON, `JSON.stringify` with no extra whitespace:

```json
{"meta":{},"days":[],"tags":[]}
```

Same three fields `repo.exportAll()` returns today (`Meta`, `DayLog[]`, `CustomTag[]`). No `format` field inside. The old `cycle-tracker-backup` string is not a supported file format anymore, including as an inner label.

AES-GCM parameters for version 1:

- Key is non-extractable.
- No additional authenticated data.
- The authentication tag stays attached to the ciphertext, as Web Crypto returns it. Do not store a separate tag field.

Password bytes are `TextEncoder` UTF-8 of the exact field value.

### What the user sees

Backup section, export. Tapping **Download backup (JSON)** does not download. It shows two fields on the same Settings page (no new modal library):

```
Password
[············]
Confirm password
[············]
[Download encrypted backup]  [Cancel]
```

Submit compares the two strings. If they differ, show `Passwords do not match.` and do not download. If they match, encrypt, then download `cycle-tracker-backup.json` with type `application/json`. Cancel, successful download, and leaving the page clear both fields. Disable the download button while encryption is in flight so a double tap cannot start two downloads.

Backup section, restore. **Restore backup** still opens the file picker.

1. File text is not JSON → `Invalid backup JSON`. No password field.
2. `format` is missing or not `cycle-tracker-backup-encrypted` → `Unsupported backup format`. No password field. This includes today's plaintext backups.
3. `version` is not `1` → `Unsupported backup version`. No password field.
4. Envelope shape is wrong (`encryption` / `salt` / `iv` / `ciphertext` missing or not strings) → `Invalid backup JSON`. No password field.
5. Envelope shape is valid → one password field and Restore / Cancel. No confirm-password field on import.

```
Password
[············]
[Restore]  [Cancel]
```

On submit, decrypt. Any failure after this point uses only `Decryption failed. Wrong password or corrupted file.` That covers a wrong password, bad base64, wrong salt or IV length, GCM failure, plaintext that is not JSON, and plaintext that does not have `meta` (object), `days` (array), and `tags` (array). Do not use a different string when the password was right but the body is garbage.

The form stays up with that error so the user can fix a typo and submit again. That second submit is the user acting, not an automatic retry. Do not loop, sleep, or call decrypt again by yourself.

After decrypt succeeds, keep the current restore gate: `window.confirm` with the existing replace-all copy, then `confirmWithDeviceLock()` when the device supports it, then `restoreBackup`. Cancel at either gate restores nothing. Clear the password either way.

Hint under the Backup heading should say the JSON backup is encrypted, that restore needs the password, and that the app does not keep the password. CSV and PDF buttons stay as they are.

If `crypto.subtle` is missing, export and the decrypt step show `Encryption is not available in this browser.` Do not write a plaintext file instead.

### Code shape

- `src/export/json.ts` owns the envelope, encryption, and decryption.
- Replace the public plaintext API. `serializeBackup` and `parseBackup` go away. Do not keep a public function that emits `cycle-tracker-backup`.
- `encryptBackup(data, password): Promise<string>` and `decryptBackup(json, password): Promise<BackupPayload>`.
- `createCycleApp.exportJson(password: string): Promise<string>` calls `encryptBackup(repo.exportAll(), password)`. The app does not remember the password.
- Settings calls `decryptBackup`, then the existing `restoreBackup({ meta, days, tags })`. The password is not an argument to `restoreBackup`.
- Inner shape check can be a private function used only after decrypt. It is not a second file format.

### Tests

Update `tests/export/json.test.ts`. Use the runtime's Web Crypto. Do not mock PBKDF2 or AES-GCM.

Cover at least:

- Encrypt then decrypt returns the same `meta`, `days`, and `tags`.
- Envelope `format`, `version`, `algorithm`, and base64 fields match this doc. Decoded salt is 32 bytes. Decoded IV is 12 bytes.
- Wrong password throws a message matching the exact failure string.
- Flipped ciphertext bit throws that same string.
- Plaintext `cycle-tracker-backup` JSON throws unsupported format and does not ask crypto to decrypt.
- Garbage, wrong version, and a version-1 envelope missing `ciphertext` still throw the pre-password errors above.

UI tests are not required for this change unless a Settings test already covers download/restore. None does today.

### Known break

Backups already downloaded with `cycle-tracker-backup` will not restore. That is accepted. There is no in-app converter. Someone who still has that file and the live database does not need the file. Someone who only has the old file cannot get the data back through this app after the change ships.

## Left to the builder

- Whether the two forms are inline JSX in `SettingsPage` or a small component in that same folder. Behavior and copy above are fixed.
- How to clear the password state on unmount, as long as it is cleared and never persisted.
- `autoComplete`: `new-password` on the export fields, `current-password` on the import field. `type="password"`. Do not set `required` (empty is valid when both export fields match).
- Import input labels and button order, as long as there is one password field and the errors above are unchanged.
- Test helper layout.

## Out of scope for the implementer

- Do not lower the iteration count if a test is slow.
- Do not add a plaintext export flag.
- Do not encrypt CSV or PDF in the same change.
- Do not write the password into logs, error objects, or `exportedAt`.
