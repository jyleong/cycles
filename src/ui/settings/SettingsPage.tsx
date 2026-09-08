import { useRef, useState, type ChangeEvent } from 'react';
import { parseBackup, serializeBackup, type BackupFile } from '../../export/json';
import { DisclaimerBanner } from '../DisclaimerBanner';
import { useDb } from '../DbProvider';

const RESTORE_CONFIRM =
  'This replaces all local cycle data with the backup. This cannot be undone. Continue?';

export function SettingsPage() {
  const repo = useDb();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  function onDownload() {
    const json = serializeBackup(repo.exportAll());
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'cycle-tracker-backup.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function onRestoreFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    setStatus(null);
    let backup: BackupFile;
    try {
      backup = parseBackup(await file.text());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read backup.');
      return;
    }
    if (!window.confirm(RESTORE_CONFIRM)) return;
    repo.replaceAll({ meta: backup.meta, days: backup.days, tags: backup.tags });
    setStatus('Backup restored.');
  }

  return (
    <div className="settings-page">
      <h1>Settings</h1>
      <DisclaimerBanner />
      <div className="settings-actions">
        <button type="button" onClick={onDownload}>
          Download backup (JSON)
        </button>
        <button type="button" onClick={() => fileRef.current?.click()}>
          Restore backup
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={onRestoreFile}
        />
      </div>
      {error ? <p role="alert">{error}</p> : null}
      {status ? <p role="status">{status}</p> : null}
      <section className="settings-note">
        <h2>Reminders</h2>
        <p>
          On iPhone, Home Screen apps have limited notifications. Reminders may
          only appear in-app.
        </p>
      </section>
    </div>
  );
}
