import { describe, it, expect, beforeEach } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { createCycleApp } from '../../src/app/createCycleApp';
import { openMemoryDb } from '../../src/storage/sqlite';
import type { CycleApp } from '../../src/app/createCycleApp';

describe('createCycleApp', () => {
  let app: CycleApp;

  beforeEach(async () => {
    const { repo } = await openMemoryDb();
    app = createCycleApp(repo);
  });

  it('is not onboarded until applyOnboarding', () => {
    expect(app.isOnboarded()).toBe(false);
    app.applyOnboarding({
      lastPeriodOnboarding: parseIsoDate('2026-01-01'),
      typicalCycleLength: 28,
      typicalPeriodLength: 5,
    });
    expect(app.isOnboarded()).toBe(true);
    expect(app.getTodayView(parseIsoDate('2026-01-01')).day?.flow).toBe('medium');
  });

  it('logs flow through the app, not via repo in the caller', () => {
    const date = parseIsoDate('2026-03-08');
    app.logFlow(date, 'light');
    expect(app.getTodayView(date).day?.flow).toBe('light');
  });

  it('exportCsv includes the day-log header', () => {
    expect(app.exportCsv().startsWith('date,flow,mucus,intercourse')).toBe(true);
  });

  it('updates typical lengths used for predictions', () => {
    app.setTypicalLengths({ typicalCycleLength: 30, typicalPeriodLength: 4 });
    expect(app.getSettingsView()).toMatchObject({
      typicalCycleLength: 30,
      typicalPeriodLength: 4,
    });
  });

  it('toggles omitIntercourseFromPdf and exportPdf returns a PDF', async () => {
    expect(app.getSettingsView().omitIntercourseFromPdf).toBe(false);
    app.setOmitIntercourseFromPdf(true);
    expect(app.getSettingsView().omitIntercourseFromPdf).toBe(true);
    const bytes = await app.exportPdf();
    expect(new TextDecoder().decode(bytes.slice(0, 4))).toBe('%PDF');
  });
});
