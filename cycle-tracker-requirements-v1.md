# Personal Cycle Tracker — Requirements (v0 / v1)

**Status:** Draft for agreement  
**Date:** 2026-09-07  
**Audience:** Private PWA for one primary user (wife), built and maintained by spouse.  
**Product intent:** Own the data, avoid commercial subscriptions, support period prediction and trying to conceive (TTC).  
**Not a medical device.** Predictions are personal planning aids only. No contraception claims.

---

## 1. Goals and non-goals

### 1.1 Goals
- Predict the next period within about ±1 day for a regular cycle, improving with history.
- Show a fertile window to support TTC (calendar-based + cervical mucus observation; optional later BBT; not FDA-cleared, not contraception).
- Log period/spotting/flow, cervical mucus, intercourse, and a small curated symptom set, plus notes and custom tags.
- Keep all health data on-device by default.
- Work as an installable Progressive Web App on iPhone (Add to Home Screen), offline after first load.
- Export data the user owns (JSON, CSV, printable PDF).
- Optionally import historical cycles from Clue later (not blocking v0).

### 1.2 Non-goals (parked)
- Shared calendar / partner sync (needs a server). Partner looks at her phone in v1.
- Cloud account, analytics, ads, social/community.
- 200+ tracking categories, content encyclopedia, AI chat.
- Pregnancy mode, perimenopause mode, contraception-grade claims.
- Native App Store / Play Store wrappers, Apple Watch, HealthKit/Oura in v0.
- Wearable OAuth.

### 1.3 Success criteria for v1
- She can log today’s flow, cervical mucus, intercourse, and symptoms in a few taps and see the calendar update.
- App shows last-period-based prediction of next period and a fertile window.
- Data survives refresh and airplane mode.
- She can export a full backup and a doctor-friendly CSV/PDF.
- Cycle math is covered by automated tests.

---

## 2. Users and context

| Role | Notes |
|------|--------|
| Primary user | Wife; iPhone; English; metric units; coming from Clue; described as having a normal/regular cycle. |
| Builder / admin | Husband; software engineer; ~2 hours/day with AI assistance. |
| Secondary viewer | Husband may glance at her phone; no multi-device sync in v1. |

**Primary jobs (ranked)**
1. Predict periods.
2. Track the cycle to try to get pregnant (fertile window, cervical mucus, intercourse).
3. Own and export data (no subscription lock-in).

**Logging style:** Event-driven — log when something happens, not a mandatory daily check-in.

---

## 3. Functional requirements

### 3.1 Period and bleeding
- User can mark one or more days with flow: **Spotting, Light, Medium, Heavy, Super heavy**.
- **Period start** = first day in a contiguous bleed run that is Light or heavier (spotting does not start a period).
- **Period end** = after a full calendar day with no Light-or-heavier flow (spotting alone does not extend the period).
- User can edit or delete past flow on any day.
- Fast multi-day flow entry on the calendar (tap a range / paint days) is desirable in v1 if cheap; otherwise v1.1.

### 3.2 Cycle model
- A **cycle** starts on period-start day and ends the day before the next period-start.
- Persist:
  - cycle start date
  - period length (count of Light+ days)
  - cycle length (if complete)
- **Averages** use up to the last **6 complete cycles** (Clue-like), ignoring in-progress cycle.
- User can later **exclude** a cycle from averages (v1.1). v0 may omit exclude UI if averages are still correct on clean data.

### 3.3 Predictions (honest, simple first)
Not clinically validated. Document the algorithm in code and this spec.

**Next period date**
- `predicted_period_start = last_period_start + round(average_cycle_length)`
- If fewer than 2 complete cycles exist, fall back to a user-entered typical cycle length (default **28** days) and typical period length (default **5** days).
- Onboarding should ask: date of last period start, typical cycle length, typical period length.

**Period duration window**
- Predicted bleed days = predicted start + last-6 average period length (default 5).

**Fertile window (TTC, calendar method only)**
- Use a conservative calendar estimate, clearly labeled “estimate”:
  - Assume ovulation ≈ `cycle_length - 14` days from cycle start (luteal-length assumption).
  - Fertile window = ovulation day − 5 through ovulation day + 1 (6–7 days).
- Display as a range, not a single “you will ovulate at 14:00” claim.
- Accuracy target for period prediction on regular cycles: **about ±1 day** after several logged cycles. Do not promise this in the UI as a guarantee.

**What we will not do in v1**
- Claim the app can be used as birth control.
- Adjust predictions for illness, emergency contraception, or travel automatically.

### 3.4 Symptoms and experiences (curated set)
Log only when relevant. Each item is per calendar day; most are flags or small enums.

**v1 categories (must):**
- Flow (see 3.1)
- **Cervical mucus** (TTC; first-class, not buried under generic “discharge”)
- **Intercourse** (TTC; first-class)
- Pain / body: headache, bloating, cramps (optional intensity: none / mild / moderate / severe — include if it stays simple)
- Mood: small preset list (e.g. fine, happy, irritable, anxious, sad, sensitive) — multi-select OK

**v1 also:**
- Free-text **daily note**
- **Custom tags** (user-defined strings, reusable; no low cap)

**Explicitly later:** sleep scores, exercise, BBT chart, meds, 200-item taxonomy.

User can show/hide categories in a simple “customize tracking” list.

### 3.4.1 Cervical mucus (v1)

Purpose: support TTC by recording the day’s dominant mucus observation. This does **not** change the calendar fertile-window algorithm in v1; it is observational data shown on the calendar and in exports. Peak/egg-white days can later refine ovulation estimates (v1.1+).

**One primary observation per day** (simplest, matches how most people log):

| Value | Meaning (short UI label) |
|-------|--------------------------|
| `none` | None / dry |
| `sticky` | Sticky / tacky |
| `creamy` | Creamy / lotion-like |
| `watery` | Watery |
| `egg_white` | Egg-white / stretchy (most fertile-typical) |

Optional v1 extras if they stay one tap:
- **Sensation:** dry / damp / wet / slippery (optional second chip row; can slip to v1.1 if UI feels busy)
- Clearing mucus (`none`) is allowed; absence of a log means “not recorded,” not “dry.”

UI copy stays clinical and short. No long education articles in v0; a one-line hint under the control is enough (“Egg-white / stretchy is typically associated with the fertile window”).

Calendar: a small distinct mark on days with mucus logged, with a stronger mark for `egg_white`.

Insights (basic): count of egg-white days per cycle; optional list of dates. Do not auto-declare ovulation from mucus in v1.

### 3.4.2 Intercourse (v1)

Purpose: record when intercourse happened relative to the estimated fertile window and mucus pattern.

**Per day:**
- Toggle: intercourse **yes / not logged** (not logged ≠ “no”; do not force a daily no).
- Optional detail when yes (all optional, multi-select where it helps):
  - **Protection:** none (TTC default) / condom / other
  - **Count:** 1 or 2+ (optional; default 1 when yes)
  - **Note** can capture timing of day if she wants; no required AM/PM field in v0

v1 does **not** need orgasm, positions, or partner fields.

Calendar: a small discrete mark (e.g. dot or icon) on days with intercourse, readable next to period/fertile/mucus marks without clutter.

Insights (basic):
- Intercourse days this cycle
- Whether at least one intercourse day falls inside the **estimated** fertile window
- Optional: intercourse on egg-white days (helpful for TTC review; still not a fertility diagnostic)

Privacy: intercourse is in local export JSON/CSV. PDF clinician export should include it by default for TTC context, with a Settings toggle to **omit intercourse from PDF** if she is printing for a visit where that is unwanted.

### 3.5 Views
1. **Today / Track** — selected date (default today), flow + cervical mucus + intercourse + visible symptoms + tags + note, Save.
2. **Calendar** — month view:
   - logged period days
   - spotting
   - predicted period (visually distinct, e.g. outline vs solid)
   - estimated fertile window
   - cervical mucus mark (stronger for egg-white)
   - intercourse mark
   - marks for “has other symptoms/note”
3. **Insights (basic)**
   - average cycle length, average period length
   - last 6 cycle lengths listed
   - current cycle day number
   - days until predicted period
   - simple symptom frequency by cycle phase (period / follicular / fertile / luteal) if data exists
   - egg-white mucus days and intercourse days this cycle; whether intercourse overlapped the estimated fertile window
4. **Settings** — typical lengths, units (metric locked for v1), customize categories, export, about/disclaimer, optional PIN later.

Tone/visual: **Clue-like** — clean, clinical, low chrome, not default “pink femininity.” English copy. Metric units.

Education copy: **minimal** in v0 (short disclaimer + field labels only).

### 3.6 Reminders
- Optional reminder: “period may start tomorrow / today” based on prediction.
- Optional daily “log if anything happened” is **off** by default (event-driven logging).
- Implementation: Web Push / Notifications API where iOS PWA allows it.
- **iOS constraint:** push on installed PWAs is limited; v1 should degrade to in-app “upcoming” banner if OS notifications are unavailable. Document this in Settings.

### 3.7 Data ownership and export
Always available, no account.

| Format | Purpose |
|--------|---------|
| JSON | Full fidelity backup / restore (schema versioned) |
| CSV | Spreadsheet / clinician |
| PDF | Printable summary: last N cycles, averages, recent symptoms, mucus, intercourse (intercourse omit-able in Settings) |

Import from Clue: **not in v0**. Spike later if she can produce an export. Design JSON schema so a one-off importer can map Clue dates + flow.

### 3.8 Privacy
- No required signup.
- Default store: on-device only (SQLite in the browser).
- No third-party analytics or fonts that phone home if avoidable (self-host assets).
- Optional PIN / Face ID via WebAuthn or simple passcode: v1.1.
- Backup: user-triggered file download. Optional “copy backup to Files app” instructions for iOS.

---

## 4. Platform and UX constraints

- Target device: **iPhone Safari**, Add to Home Screen PWA.
- Must work **offline** after first successful load (service worker + cached app shell + local DB).
- Responsive layout; design for 390×844-class screens first.
- Safe areas / notch; large tap targets (min ~44px).
- Install prompt / short “Add to Home Screen” help sheet on first visit from Safari.
- Android Chrome should not be broken, but is not the design target.

### PWA manifest (intent)
- Name, short name, standalone display, theme color aligned with UI.
- Icons (180+ for iOS apple-touch-icon).
- `start_url` that restores last view if cheap.

---

## 5. Technical requirements

### 5.1 Suggested stack
You asked for TypeScript, a decent build system, React-familiar frontend, local SQLite.

**Proposal:**
- **Vite + React + TypeScript**
- **React Router** (calendar / today / insights / settings)
- **sql.js** (SQLite compiled to WASM) **or** **Dexie/IndexedDB** if WASM + persistence on iOS Safari is painful
  - Preference: SQLite via sql.js + persist ArrayBuffer to IndexedDB so SQL and tests stay close to “real SQLite.”
  - Fallback if iOS persistence is flaky: IndexedDB with a thin repository interface so storage is swappable.
- **date-fns** or **Temporal** polyfill for date math (store dates as `YYYY-MM-DD` in local timezone; never UTC-shift calendar days).
- **Vitest** for domain/algorithm unit tests (no DOM required).
- **Playwright** later for smoke tests; not required on day one.
- PDF: client-side (e.g. pdf-lib) so export works offline.
- PWA: `vite-plugin-pwa` (Workbox) with precache + runtime cache for app shell.

Hosting (undecided): static files on personal host or GitHub Pages. App must not require an API.

### 5.2 Domain layer (test this hard)
Pure TypeScript functions, no React:

- `inferPeriods(flowByDate) -> Period[]`
- `buildCycles(periods) -> Cycle[]`
- `averages(cycles, options) -> { cycleLength, periodLength }`
- `predict(lastPeriodStart, averages, today) -> Prediction`
- `fertileWindow(cycleStart, cycleLength) -> { start, end, ovulationEstimate }`
- `phaseForDate(date, cycle) -> period | follicular | fertile | luteal`

Property-style / fixture tests:
- spotting does not start or extend a period
- one gap day ends a period
- back-to-back days of light+ are one period
- averages use at most last 6 complete cycles
- prediction uses integer day offsets, no TZ drift around DST
- empty history uses onboarding defaults
- fertile window never presented as certain ovulation

### 5.3 Data schema (v1 sketch)

`meta`: schema_version, created_at, typical_cycle_length, typical_period_length, last_period_onboarding.

`day_log`:
- date (PK, ISO date)
- flow: enum | null (`spotting` \| `light` \| `medium` \| `heavy` \| `super_heavy`)
- mucus: enum | null (`none` \| `sticky` \| `creamy` \| `watery` \| `egg_white`)
- mucus_sensation: enum | null (`dry` \| `damp` \| `wet` \| `slippery`) — optional column; may ship unused in v0
- intercourse: integer count | 0 | null (`null` = not logged, `0` reserved if we later add explicit “no”)
- intercourse_protection: enum | null (`none` \| `condom` \| `other`)
- symptoms: JSON array of { id, intensity? }
- tags: JSON string array
- note: text
- updated_at

`custom_tag`: id, label, archived

Do not store derived cycles as source of truth; recompute from `day_log` flow. Optionally cache predictions for UI speed.

### 5.4 Quality bar
- TypeScript strict.
- Domain tests required before UI polish.
- Accessibility: labels on controls, contrast similar to Clue-like UI, don’t rely on color alone for period vs prediction.

---

## 6. Phased delivery

### v0 — walking skeleton (first slice)
- PWA shell, offline, local DB persist.
- Onboarding: last period start + typical lengths.
- Calendar + today: log flow only.
- Infer period, show current cycle day, predict next period.
- JSON export.
- Algorithm unit tests.

### v1 — daily usable
- Spotting vs flow distinction.
- Cervical mucus (none / sticky / creamy / watery / egg-white).
- Intercourse (yes + optional protection / count).
- Curated symptoms + mood + notes + custom tags.
- Fertile window on calendar; mucus and intercourse marks.
- Basic insights (averages, last 6 cycles, days-until).
- CSV + PDF export.
- Reminder UX with iOS fallback.
- Customize which symptom chips show.
- Install / Add to Home Screen guidance.

### v1.1+
- Exclude cycle from averages.
- Clue import spike.
- PIN lock.
- Multi-day paint-to-log.
- BBT.
- Partner sync (explicitly requires backend — out of band).

---

## 7. Open decisions (small)

1. SQLite-WASM vs IndexedDB as the first persistence backend on iOS Safari (spike in v0).
2. Exact mood and discharge vocab (propose defaults; she can rename via tags).
3. PDF layout density (one page summary vs multi-month).
4. Hosting URL and custom domain.
5. Whether cramps/headache intensity is v1 or flag-only.
6. Whether mucus “sensation” (dry/damp/wet/slippery) ships in v1 or stays v1.1.
7. Whether PDF omits intercourse by default or includes it with an opt-out.

---

## 8. Disclaimer copy (v0, short)

> This app helps you log cycles and estimate upcoming periods and fertile days from your own history. It is not a medical device and is not birth control. Estimates can be wrong. Talk to a clinician about fertility and health concerns.

---

## 9. Glossary

- **Flow:** Light / Medium / Heavy / Super heavy bleeding.
- **Spotting:** Very light blood that does not count as period.
- **Cycle length:** Days from period start through day before next period start.
- **Period length:** Count of Light-or-heavier days in that bleed.
- **Fertile window (app):** Calendar estimate only, for TTC planning.
- **Cervical mucus:** Observed cervical fluid that day; egg-white/stretchy is the fertile-typical type. Not used to compute predictions in v1.
- **Intercourse:** Logged sexual intercourse that calendar day. `not logged` is distinct from “did not happen.”
