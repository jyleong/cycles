# Cycle Tracker — v1 shipped

The implementation plan is done. Device verification was done by the product owner. This file is a record of what shipped, not a backlog.

**Spec:** [cycle-tracker-requirements-v1.md](../../../cycle-tracker-requirements-v1.md) (copy: [docs/superpowers/specs/2026-09-07-cycle-tracker-requirements.md](../specs/2026-09-07-cycle-tracker-requirements.md))

## What shipped

Private, installable iPhone PWA. No account, no server, no analytics. Data is sql.js in IndexedDB.

| Area | In v1 |
|------|--------|
| Onboarding | Last period start, typical cycle (default 28), typical period (default 5) |
| Today | Flow, mucus, intercourse, pain/mood, tags, notes |
| Calendar | Sunday-first month. Logged period, spotting, predicted period, estimated fertile window, mucus / intercourse / other-data marks |
| Insights | Averages (last 6 complete cycles), cycle day, days-until, egg-white and intercourse this cycle, symptom counts by phase |
| Settings | Typical lengths, metric locked, visible symptom chips, JSON + CSV backup/restore, on-device PDF for clinician, reminders, A2HS help, disclaimer |
| Reminders | Opt-in in-app banners for period-today/tomorrow and daily log. iOS: no push server |
| PWA | Offline after first load, Add to Home Screen help |
| Public site | Landing `/`, privacy `/privacy`; tracker `/app`; A2HS `start_url` `/app/today`; no sync |

**Not in v1 (parked):** Clue import, PIN, exclude cycle from averages, multi-day paint, BBT, partner sync, mucus sensation chips, HealthKit.

## Architecture

- `src/domain/` — pure cycle math (periods, averages, predict, fertile window, insights). No React.
- `src/storage/` — SQLite schema + `CycleRepo`. Derived cycles are never stored.
- `src/app/` — `createCycleApp`: use-cases. Screens call `useApp()`, not `repo.upsertDay`.
- `src/ui/` — pages and widgets. `DbProvider` opens sql.js and injects `CycleApp`.
- `src/export/` — versioned JSON backup, CSV of day logs, on-device PDF summary.

## Rules that still bind

- Civil dates are `YYYY-MM-DD` local; no UTC midnight for calendar days.
- Period start = first Light-or-heavier day. Spotting does not start or extend a period.
- Averages: last 6 **complete** cycles. Prediction uses history only if `sampleSize >= 2`; else typical 28/5.
- Fertile window is a **calendar estimate**: `ovulationEstimate = cycleStart + (L - 14)`, window = ovulation−5 through ovulation+1 inclusive. Mucus does not feed it. Period fill wins if it overlaps. Details: [README](../../../README.md#estimated-fertile-window).
- Intercourse `null` = not logged. Not a medical device; not birth control.

## Tests

`npm test` — Vitest domain, storage, export, and app helpers.
