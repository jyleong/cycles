# Cycle Tracker

A private, on-device PWA for logging periods and estimating the next period from history. Built for one primary user (iPhone Safari → Add to Home Screen). There is no account, no server, and no analytics.

This is **not a medical device** and **not birth control**. Estimates can be wrong.

**Spec:** [cycle-tracker-requirements-v1.md](cycle-tracker-requirements-v1.md)  
**What shipped:** [docs/superpowers/plans/2026-09-07-cycle-tracker.md](docs/superpowers/plans/2026-09-07-cycle-tracker.md)

## What works today

- Public site: landing `/` and privacy `/privacy` (sendable when hosted; no account, no sync)
- Tracker under `/app` (Add to Home Screen opens `/app/today`)
- Onboarding: last period start, typical cycle length (default 28), typical period length (default 5)
- Today: flow, cervical mucus, intercourse, symptoms/mood, tags, notes
- Calendar: logged bleed, spotting, predicted period, estimated fertile window, mucus / intercourse / other-data marks
- Insights: averages, last 6 cycle lengths, cycle day, days-until, egg-white and intercourse this cycle
- Settings: typical lengths, symptom chips, JSON + CSV backup, on-device PDF for a clinician visit, reminders, Add to Home Screen, disclaimer
- Installable PWA; data stays in the browser (sql.js → IndexedDB)

v1 is verified. Parked items (Clue import, PIN, BBT, …) are listed in the shipped note.

## Estimated fertile window

This is a **calendar estimate**, not observed ovulation. Mucus, BBT, and intercourse logs do **not** change it. The UI must never treat a day as certain ovulation or as birth control.

**Inputs**

1. **Cycle start** = last inferred period start (first Light-or-heavier day of the latest bleed). Spotting does not start a period.
2. **Cycle length** `L`:
   - If there are at least **2 complete** cycles, `L = round(mean of up to the last 6 complete cycle lengths)`.
   - Otherwise `L` is the onboarding typical length (default **28**).

**Formula** (civil dates, local `YYYY-MM-DD`, no timezone shift)

```
ovulationEstimate = cycleStart + (L - 14) days
windowStart       = ovulationEstimate - 5 days
windowEnd         = ovulationEstimate + 1 day   (inclusive)
```

That is a luteal-length assumption: ovulation is placed **14 days before the next expected period**, which is the same as “`L - 14` days after cycle start” as a **day offset**, not a 1-based cycle-day number.

**28-day example.** Cycle starts 1 January, `L = 28`:

| | Date |
|--|--|
| Ovulation estimate | 15 January (`1 + 14`) |
| Fertile window | **10–16 January** inclusive (7 days) |

If we had treated “cycle day 14” as 1-based, ovulation would land on 14 January. The app does **not** do that. Code: `src/domain/fertileWindow.ts`.

**Where it is painted.** The calendar applies this window to the **current** cycle (from last period start) and the **next** cycle (from the predicted next period start), using the same `L`. If a day is already a logged Light+ period day, the period mark wins over the fertile band.

**Insights** uses the same window for “intercourse overlapped the estimated fertile window this cycle.” Egg-white mucus is listed for review only; it is not fed back into the dates.

## Requirements

- Node.js 20+ (Vite 6)
- npm

## Run locally

```bash
npm install
npm test
npm run dev
```

- Landing: [http://localhost:5173/](http://localhost:5173/)
- Privacy: [http://localhost:5173/privacy](http://localhost:5173/privacy)
- Tracker: [http://localhost:5173/app](http://localhost:5173/app) (onboarding on first visit, then Today / Calendar / Insights / Settings)

When hosted, send the site root and `/privacy`. The tracker lives at `/app`. A2HS opens `/app/today`, not the marketing page.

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

Then in Safari: Share → **Add to Home Screen**. The home-screen icon opens the tracker (`/app/today`). iOS notifications are limited for Home Screen apps; Phase 0 documents that in Settings. The in-app UI is the reliable reminder path.

### Data and backup

- Storage is local only. Clearing site data wipes the database. There is no account sync.
- Settings → **Download backup (JSON)** for a full-fidelity file. Save it to Files on iOS.
- **Restore backup** replaces all local data after a confirm. Unlocking the phone / Files uses Face ID or the device passcode — that prompt is Apple’s; the website never sees the PIN.
- Settings → **Download PDF** builds an on-device summary for a clinician visit (optional omit-intercourse toggle).

## Layout

| Path | Role |
|------|------|
| `src/domain/` | Pure cycle math (no React). Test this hard. |
| `src/storage/` | SQLite schema, `CycleRepo`, IndexedDB persist |
| `src/app/` | `createCycleApp` use-cases; UI calls `useApp()` |
| `src/export/` | Versioned JSON backup, CSV, on-device PDF summary |
| `src/ui/` | Screens: onboarding, today, calendar, insights, settings. Layout is Tailwind; calendar marks stay in `src/ui/calendar-marks.css`. |
| `tests/` | Vitest (domain, storage, export, app, UI helpers) |

Cycles are never stored as source of truth. They are recomputed from `day_log.flow`.

## Disclaimer

This app helps you log cycles and estimate upcoming periods and fertile days from your own history. It is not a medical device and is not birth control. Estimates can be wrong. Talk to a clinician about fertility and health concerns.
