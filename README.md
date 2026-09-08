# Cycle Tracker

A private, on-device PWA for logging periods and estimating the next period from history. Built for one primary user (iPhone Safari → Add to Home Screen). There is no account, no server, and no analytics.

This is **not a medical device** and **not birth control**. Estimates can be wrong.

**Spec:** [cycle-tracker-requirements-v1.md](cycle-tracker-requirements-v1.md)  
**Plan:** [docs/superpowers/plans/2026-09-07-cycle-tracker.md](docs/superpowers/plans/2026-09-07-cycle-tracker.md)

## What works today (Phase 0)

- Onboarding: last period start, typical cycle length (default 28), typical period length (default 5)
- Today: log spotting / light / medium / heavy / super heavy for any date
- Calendar: logged bleed (solid), spotting (dot), predicted next period (outline)
- Cycle math: infer periods from flow, last-6-cycle averages, next-period prediction
- JSON backup and restore (Settings)
- Installable PWA; app shell cached after first load
- All health data stays in the browser (SQLite via sql.js, persisted to IndexedDB)

## Not in Phase 0 (next: Phase 1)

Cervical mucus, intercourse, symptoms/mood/tags/notes, fertile-window marks on the calendar, Insights, CSV/PDF export, and period-reminder banners. See the plan, Tasks 17–28.

## Requirements

- Node.js 20+ (Vite 6)
- npm

## Run locally

```bash
npm install
npm test
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). First visit shows onboarding, then Today / Calendar / Insights (placeholder) / Settings.

Other scripts:

```bash
npm run build      # typecheck + production bundle
npm run preview    # serve the production build (needed to exercise the service worker)
npm run test:watch
```

### iPhone on the same network

`npm run dev` binds to localhost by default. To try Add to Home Screen from a phone, either:

1. Serve the production build on your LAN (`npm run build && npm run preview -- --host`), or
2. Use a tunnel / your usual static host.

Then in Safari: Share → **Add to Home Screen**. iOS notifications are limited for Home Screen apps; Phase 0 documents that in Settings. The in-app UI is the reliable reminder path.

### Data and backup

- Storage is local only. Clearing site data wipes the database.
- Settings → **Download backup (JSON)** for a full-fidelity file. Save it to Files on iOS.
- **Restore backup** replaces all local data after a confirm.

## Layout

| Path | Role |
|------|------|
| `src/domain/` | Pure cycle math (no React). Test this hard. |
| `src/storage/` | SQLite schema, `CycleRepo`, IndexedDB persist |
| `src/export/` | Versioned JSON backup |
| `src/ui/` | Screens: onboarding, today, calendar, settings |
| `tests/` | Vitest (domain, storage, export, UI helpers) |

Cycles are never stored as source of truth. They are recomputed from `day_log.flow`.

## Disclaimer

This app helps you log cycles and estimate upcoming periods and fertile days from your own history. It is not a medical device and is not birth control. Estimates can be wrong. Talk to a clinician about fertility and health concerns.
