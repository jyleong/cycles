import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  MOOD_IDS,
  MOOD_LABELS,
  PAIN_IDS,
  PAIN_LABELS,
} from '../../domain/catalog';
import { decryptBackup, readEncryptedEnvelope } from '../../export/json';
import {
  confirmWithDeviceLock,
  deviceUnlockAvailable,
} from '../../pwa/deviceUnlock';
import { DISCLAIMER_COPY, DisclaimerBanner } from '../DisclaimerBanner';
import { useApp } from '../DbProvider';
import { isSymptomVisible } from '../today/isSymptomVisible';

const RESTORE_CONFIRM =
  'This replaces all local cycle data. Your iPhone may ask for Face ID or passcode (that stays on the device). Continue?';
const ENCRYPTION_UNAVAILABLE = 'Encryption is not available in this browser.';

const H2 = 'mb-1 text-sm font-semibold';
const HINT = 'mb-2 text-[0.8125rem] leading-[1.45] text-muted';
const SUB = 'mt-3 mb-1.5 text-[0.8125rem] font-semibold text-muted';
const TOGGLE_LIST = 'm-0 flex list-none flex-col gap-1 p-0';
const TOGGLE =
  'flex min-h-tap cursor-pointer items-center justify-between gap-3 px-1';
const INPUT =
  'min-h-tap w-full rounded-lg border border-border bg-surface px-3 text-ink';
const ACTION =
  'min-h-tap w-full rounded-lg border border-border bg-surface px-4 text-left font-semibold text-ink first:border-accent first:bg-accent first:text-white';

export function SettingsPage() {
  const app = useApp();
  const fileRef = useRef<HTMLInputElement>(null);
  const exportGen = useRef(0);
  const importGen = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [lengthError, setLengthError] = useState<string | null>(null);
  const [, setEpoch] = useState(0);
  const settings = app.getSettingsView();
  const visibleSymptomIds = settings.visibleSymptomIds;
  const [cycleLength, setCycleLength] = useState(
    String(settings.typicalCycleLength),
  );
  const [periodLength, setPeriodLength] = useState(
    String(settings.typicalPeriodLength),
  );
  const [exportOpen, setExportOpen] = useState(false);
  const [exportPassword, setExportPassword] = useState('');
  const [exportConfirm, setExportConfirm] = useState('');
  const [exportBusy, setExportBusy] = useState(false);
  const [importText, setImportText] = useState<string | null>(null);
  const [importPassword, setImportPassword] = useState('');
  const [importBusy, setImportBusy] = useState(false);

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

  function clearExport() {
    exportGen.current += 1;
    setExportOpen(false);
    setExportPassword('');
    setExportConfirm('');
    setExportBusy(false);
  }

  function clearImport() {
    importGen.current += 1;
    setImportText(null);
    setImportPassword('');
    setImportBusy(false);
  }

  function onDownload() {
    clearImport();
    setError(null);
    setStatus(null);
    setExportPassword('');
    setExportConfirm('');
    setExportOpen(true);
  }

  async function onExportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (exportPassword !== exportConfirm) {
      setError('Passwords do not match.');
      return;
    }
    if (!globalThis.crypto?.subtle) {
      setError(ENCRYPTION_UNAVAILABLE);
      return;
    }
    const gen = exportGen.current;
    setExportBusy(true);
    setError(null);
    try {
      const json = await app.exportJson(exportPassword);
      if (gen !== exportGen.current) return;
      downloadBlob(new Blob([json], { type: 'application/json' }), 'cycle-tracker-backup.json');
      clearExport();
    } catch (err) {
      if (gen !== exportGen.current) return;
      setError(err instanceof Error ? err.message : 'Could not write backup.');
    } finally {
      if (gen === exportGen.current) setExportBusy(false);
    }
  }

  function onDownloadCsv() {
    const csv = app.exportCsv();
    downloadBlob(new Blob([csv], { type: 'text/csv' }), 'cycle-tracker-days.csv');
  }

  async function onDownloadPdf() {
    const bytes = await app.exportPdf();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    downloadBlob(
      new Blob([copy.buffer], { type: 'application/pdf' }),
      'cycles-summary.pdf',
    );
  }

  function setOmitIntercourseFromPdf(on: boolean) {
    app.setOmitIntercourseFromPdf(on);
    setEpoch((n) => n + 1);
  }

  async function onRestoreFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    clearExport();
    setError(null);
    setStatus(null);
    setImportPassword('');
    const text = await file.text();
    try {
      readEncryptedEnvelope(text);
    } catch (err) {
      clearImport();
      setError(err instanceof Error ? err.message : 'Could not read backup.');
      return;
    }
    if (!globalThis.crypto?.subtle) {
      clearImport();
      setError(ENCRYPTION_UNAVAILABLE);
      return;
    }
    setImportText(text);
  }

  async function onImportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (importText === null || importBusy) return;
    if (!globalThis.crypto?.subtle) {
      setError(ENCRYPTION_UNAVAILABLE);
      return;
    }
    const gen = importGen.current;
    setImportBusy(true);
    setError(null);
    try {
      const backup = await decryptBackup(importText, importPassword);
      if (gen !== importGen.current) return;
      if (!window.confirm(RESTORE_CONFIRM)) {
        clearImport();
        return;
      }
      if (deviceUnlockAvailable()) {
        try {
          await confirmWithDeviceLock();
        } catch {
          clearImport();
          return;
        }
      }
      if (gen !== importGen.current) return;
      app.restoreBackup(backup);
      const next = app.getSettingsView();
      setCycleLength(String(next.typicalCycleLength));
      setPeriodLength(String(next.typicalPeriodLength));
      setEpoch((n) => n + 1);
      clearImport();
      setStatus('Backup restored.');
    } catch (err) {
      if (gen !== importGen.current) return;
      setError(err instanceof Error ? err.message : 'Could not read backup.');
    } finally {
      if (gen === importGen.current) setImportBusy(false);
    }
  }

  function setSymptomShown(id: string, show: boolean) {
    app.setSymptomShown(id, show);
    setEpoch((n) => n + 1);
  }

  function onSaveLengths(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typicalCycleLength = Number(cycleLength);
    const typicalPeriodLength = Number(periodLength);
    if (
      !Number.isInteger(typicalCycleLength) ||
      typicalCycleLength < 15 ||
      typicalCycleLength > 60
    ) {
      setLengthError('Typical cycle length must be 15–60 days.');
      return;
    }
    if (
      !Number.isInteger(typicalPeriodLength) ||
      typicalPeriodLength < 1 ||
      typicalPeriodLength > 15
    ) {
      setLengthError('Typical period length must be 1–15 days.');
      return;
    }
    setLengthError(null);
    app.setTypicalLengths({ typicalCycleLength, typicalPeriodLength });
    setEpoch((n) => n + 1);
    setStatus('Typical lengths saved.');
  }

  return (
    <div className="flex max-w-md flex-col gap-4">
      <h1>Settings</h1>
      <DisclaimerBanner />

      <section>
        <h2 className={H2}>Typical lengths</h2>
        <p className={HINT}>
          Used for predictions until at least two complete cycles are logged.
        </p>
        <form className="flex flex-col gap-2" onSubmit={onSaveLengths}>
          <label className="mt-2 text-sm font-semibold" htmlFor="settings-cycle-length">
            Typical cycle length (days)
          </label>
          <input
            id="settings-cycle-length"
            type="number"
            required
            min={15}
            max={60}
            step={1}
            className={INPUT}
            value={cycleLength}
            onChange={(e) => setCycleLength(e.target.value)}
          />
          <label className="mt-2 text-sm font-semibold" htmlFor="settings-period-length">
            Typical period length (days)
          </label>
          <input
            id="settings-period-length"
            type="number"
            required
            min={1}
            max={15}
            step={1}
            className={INPUT}
            value={periodLength}
            onChange={(e) => setPeriodLength(e.target.value)}
          />
          {lengthError ? (
            <p className="m-0 text-[#8a2b2b]" role="alert">
              {lengthError}
            </p>
          ) : null}
          <button
            type="submit"
            className="mt-4 min-h-tap rounded-lg bg-accent px-4 font-semibold text-white"
          >
            Save lengths
          </button>
        </form>
        <p className={HINT}>Units: Metric (locked)</p>
      </section>

      <section>
        <h2 className={H2}>Visible symptoms</h2>
        <p className={HINT}>
          Hidden chips stay in past days and backups; they only leave Today.
        </p>
        <h3 className={SUB}>Pain</h3>
        <ul className={TOGGLE_LIST}>
          {PAIN_IDS.map((id) => {
            const shown = isSymptomVisible(id, visibleSymptomIds);
            const inputId = `visible-symptom-${id}`;
            return (
              <li key={id}>
                <label className={TOGGLE} htmlFor={inputId}>
                  <span>{PAIN_LABELS[id]}</span>
                  <input
                    id={inputId}
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-accent"
                    checked={shown}
                    onChange={(e) => setSymptomShown(id, e.target.checked)}
                  />
                </label>
              </li>
            );
          })}
        </ul>
        <h3 className={SUB}>Mood</h3>
        <ul className={TOGGLE_LIST}>
          {MOOD_IDS.map((id) => {
            const shown = isSymptomVisible(id, visibleSymptomIds);
            const inputId = `visible-symptom-${id}`;
            return (
              <li key={id}>
                <label className={TOGGLE} htmlFor={inputId}>
                  <span>{MOOD_LABELS[id]}</span>
                  <input
                    id={inputId}
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-accent"
                    checked={shown}
                    onChange={(e) => setSymptomShown(id, e.target.checked)}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className={H2}>Backup</h2>
        <p className={HINT}>
          Download an encrypted JSON backup, then save it to Files. Restore needs
          that password. The app does not store it. iPhone lock (Face ID or
          passcode) still protects the restore sheet.
        </p>
        <ul className={TOGGLE_LIST}>
          <li>
            <label className={TOGGLE} htmlFor="omit-intercourse-from-pdf">
              <span>Omit intercourse from PDF</span>
              <input
                id="omit-intercourse-from-pdf"
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-accent"
                checked={settings.omitIntercourseFromPdf}
                onChange={(e) => setOmitIntercourseFromPdf(e.target.checked)}
              />
            </label>
          </li>
        </ul>
        <div className="flex flex-col gap-2">
          {exportOpen ? (
            <form className="flex flex-col gap-2" onSubmit={(e) => void onExportSubmit(e)}>
              <label className="mt-2 text-sm font-semibold" htmlFor="export-password">
                Password
              </label>
              <input
                id="export-password"
                type="password"
                autoComplete="new-password"
                className={INPUT}
                value={exportPassword}
                onChange={(e) => setExportPassword(e.target.value)}
              />
              <label className="mt-2 text-sm font-semibold" htmlFor="export-password-confirm">
                Confirm password
              </label>
              <input
                id="export-password-confirm"
                type="password"
                autoComplete="new-password"
                className={INPUT}
                value={exportConfirm}
                onChange={(e) => setExportConfirm(e.target.value)}
              />
              <button type="submit" className={ACTION} disabled={exportBusy}>
                Download encrypted backup
              </button>
              <button
                type="button"
                className={ACTION}
                onClick={() => {
                  clearExport();
                  setError(null);
                }}
                disabled={exportBusy}
              >
                Cancel
              </button>
            </form>
          ) : (
            <button type="button" className={ACTION} onClick={onDownload}>
              Download backup (JSON)
            </button>
          )}
          <button type="button" className={ACTION} onClick={onDownloadCsv}>
            Download CSV
          </button>
          <button type="button" className={ACTION} onClick={() => void onDownloadPdf()}>
            Download PDF
          </button>
          {importText !== null ? (
            <form className="flex flex-col gap-2" onSubmit={(e) => void onImportSubmit(e)}>
              <label className="mt-2 text-sm font-semibold" htmlFor="import-password">
                Password
              </label>
              <input
                id="import-password"
                type="password"
                autoComplete="current-password"
                className={INPUT}
                value={importPassword}
                onChange={(e) => setImportPassword(e.target.value)}
              />
              <button type="submit" className={ACTION} disabled={importBusy}>
                Restore
              </button>
              <button
                type="button"
                className={ACTION}
                onClick={() => {
                  clearImport();
                  setError(null);
                }}
                disabled={importBusy}
              >
                Cancel
              </button>
            </form>
          ) : (
            <button type="button" className={ACTION} onClick={() => fileRef.current?.click()}>
              Restore backup
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={onRestoreFile}
          />
        </div>
        {error ? (
          <p className="m-0 text-[#8a2b2b]" role="alert">
            {error}
          </p>
        ) : null}
        {status ? (
          <p className="m-0 text-muted" role="status">
            {status}
          </p>
        ) : null}
      </section>

      <section>
        <h2 className={H2}>Reminders</h2>
        <ul className={TOGGLE_LIST}>
          <li>
            <label className={TOGGLE} htmlFor="reminder-period">
              <span>Period start reminder</span>
              <input
                id="reminder-period"
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-accent"
                checked={settings.notificationPeriodReminder}
                onChange={(e) => setPeriodReminder(e.target.checked)}
              />
            </label>
          </li>
          <li>
            <label className={TOGGLE} htmlFor="reminder-daily">
              <span>Daily log reminder</span>
              <input
                id="reminder-daily"
                type="checkbox"
                className="h-5 w-5 shrink-0 accent-accent"
                checked={settings.notificationDailyLog}
                onChange={(e) => setDailyLogReminder(e.target.checked)}
              />
            </label>
          </li>
        </ul>
        <p className="mt-3 max-w-xl text-sm text-muted">
          On iPhone, Home Screen apps have limited notifications. This banner
          still appears in the app.
        </p>
      </section>

      <section>
        <h2 className={H2}>Add to Home Screen</h2>
        <p className={HINT}>
          In Safari, tap Share, then Add to Home Screen. The tracker stays on
          this device and works offline after the first load.
        </p>
      </section>

      <section>
        <h2 className={H2}>About</h2>
        <p className={HINT}>{DISCLAIMER_COPY}</p>
      </section>
    </div>
  );
}
