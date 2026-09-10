import { useRef, useState, type ChangeEvent } from 'react';
import {
  MOOD_IDS,
  MOOD_LABELS,
  PAIN_IDS,
  PAIN_LABELS,
} from '../../domain/catalog';
import { daysToCsv } from '../../export/csv';
import { parseBackup, serializeBackup, type BackupFile } from '../../export/json';
import { DisclaimerBanner } from '../DisclaimerBanner';
import { useDb } from '../DbProvider';
import { notifyRemindersChanged } from '../reminders/remindersVersion';
import { isSymptomVisible } from '../today/isSymptomVisible';

const RESTORE_CONFIRM =
  'This replaces all local cycle data with the backup. This cannot be undone. Continue?';

const CATALOG_SYMPTOM_IDS: string[] = [...PAIN_IDS, ...MOOD_IDS];

function nextVisibleSymptomIds(
  current: string[] | null,
  id: string,
  show: boolean,
): string[] | null {
  const base = current ?? [...CATALOG_SYMPTOM_IDS];
  const next = show
    ? base.includes(id)
      ? base
      : [...base, id]
    : base.filter((x) => x !== id);
  if (
    next.length === CATALOG_SYMPTOM_IDS.length &&
    CATALOG_SYMPTOM_IDS.every((cid) => next.includes(cid))
  ) {
    return null;
  }
  return next;
}

export function SettingsPage() {
  const repo = useDb();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [, setEpoch] = useState(0);
  const meta = repo.getMeta();
  const visibleSymptomIds = meta.visibleSymptomIds;

  function setPeriodReminder(on: boolean) {
    repo.setMeta({ notificationPeriodReminder: on });
    setEpoch((n) => n + 1);
    notifyRemindersChanged();
    if (on && typeof Notification !== 'undefined') {
      void Notification.requestPermission();
    }
  }

  function setDailyLogReminder(on: boolean) {
    repo.setMeta({ notificationDailyLog: on });
    setEpoch((n) => n + 1);
    notifyRemindersChanged();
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
    const json = serializeBackup(repo.exportAll());
    downloadBlob(new Blob([json], { type: 'application/json' }), 'cycle-tracker-backup.json');
  }

  function onDownloadCsv() {
    const csv = daysToCsv(repo.exportAll().days);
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
    repo.replaceAll({ meta: backup.meta, days: backup.days, tags: backup.tags });
    setEpoch((n) => n + 1);
    setStatus('Backup restored.');
  }

  function setSymptomShown(id: string, show: boolean) {
    repo.setMeta({
      visibleSymptomIds: nextVisibleSymptomIds(visibleSymptomIds, id, show),
    });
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
                checked={meta.notificationPeriodReminder}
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
                checked={meta.notificationDailyLog}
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
