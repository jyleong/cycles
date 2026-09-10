import { useRef, useState, type ChangeEvent } from 'react';
import {
  MOOD_IDS,
  MOOD_LABELS,
  PAIN_IDS,
  PAIN_LABELS,
} from '../../domain/catalog';
import { parseBackup, type BackupFile } from '../../export/json';
import { DisclaimerBanner } from '../DisclaimerBanner';
import { useApp } from '../DbProvider';
import { isSymptomVisible } from '../today/isSymptomVisible';

const RESTORE_CONFIRM =
  'This replaces all local cycle data with the backup. This cannot be undone. Continue?';

export function SettingsPage() {
  const app = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [, setEpoch] = useState(0);
  const settings = app.getSettingsView();
  const visibleSymptomIds = settings.visibleSymptomIds;

  function setPeriodReminder(on: boolean) {
    app.setPeriodReminder(on);
    setEpoch((n) => n + 1);
  }

  function setDailyLogReminder(on: boolean) {
    app.setDailyLogReminder(on);
    setEpoch((n) => n + 1);
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  function onDownload() {
    downloadBlob(
      new Blob([app.exportJson()], { type: 'application/json' }),
      'cycle-tracker-backup.json',
    );
  }

  function onDownloadCsv() {
    const csv = app.exportCsv();
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'cycle-tracker-days.csv');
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
    app.restoreBackup(backup);
    setEpoch((n) => n + 1);
    setStatus('Backup restored.');
  }

  function setSymptomShown(id: string, show: boolean) {
    app.setSymptomShown(id, show);
    setEpoch((n) => n + 1);
  }

  return (
    <div className="settings-page">
      <h1>Settings</h1>
      <DisclaimerBanner />
      <section className="settings-symptoms">
        <h2>Visible symptoms</h2>
        <p className="settings-symptoms__hint">
          Hidden chips stay in past days and backups; they only leave Today.
        </p>
        <h3 className="subsection-label">Pain</h3>
        <ul className="settings-toggle-list">
          {PAIN_IDS.map((id) => {
            const shown = isSymptomVisible(id, visibleSymptomIds);
            const inputId = `visible-symptom-${id}`;
            return (
              <li key={id}>
                <label className="settings-toggle" htmlFor={inputId}>
                  <span>{PAIN_LABELS[id]}</span>
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={shown}
                    onChange={(e) => setSymptomShown(id, e.target.checked)}
                  />
                </label>
              </li>
            );
          })}
        </ul>
        <h3 className="subsection-label">Mood</h3>
        <ul className="settings-toggle-list">
          {MOOD_IDS.map((id) => {
            const shown = isSymptomVisible(id, visibleSymptomIds);
            const inputId = `visible-symptom-${id}`;
            return (
              <li key={id}>
                <label className="settings-toggle" htmlFor={inputId}>
                  <span>{MOOD_LABELS[id]}</span>
                  <input
                    id={inputId}
                    type="checkbox"
                    checked={shown}
                    onChange={(e) => setSymptomShown(id, e.target.checked)}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="settings-actions">
        <button type="button" onClick={onDownload}>
          Download backup (JSON)
        </button>
        <button type="button" onClick={onDownloadCsv}>
          Download CSV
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
      <section className="settings-reminders">
        <h2>Reminders</h2>
        <ul className="settings-toggle-list">
          <li>
            <label className="settings-toggle" htmlFor="reminder-period">
              <span>Period start reminder</span>
              <input
                id="reminder-period"
                type="checkbox"
                checked={settings.notificationPeriodReminder}
                onChange={(e) => setPeriodReminder(e.target.checked)}
              />
            </label>
          </li>
          <li>
            <label className="settings-toggle" htmlFor="reminder-daily">
              <span>Daily log reminder</span>
              <input
                id="reminder-daily"
                type="checkbox"
                checked={settings.notificationDailyLog}
                onChange={(e) => setDailyLogReminder(e.target.checked)}
              />
            </label>
          </li>
        </ul>
        <p className="settings-reminders__hint">
          On iPhone, Home Screen apps have limited notifications. This banner
          still appears in the app.
        </p>
      </section>
    </div>
  );
}
