# Cycle Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a private, installable iPhone PWA that logs cycle events on-device, predicts the next period and an estimated fertile window from history, and exports data the user owns.

**Architecture:** Pure TypeScript domain layer (no React) owns period inference, cycles, averages, and predictions. A thin SQLite (`sql.js`) repository persists `day_log` rows and onboarding meta to IndexedDB. React Router screens (Today, Calendar, Insights, Settings) recompute derived cycles from flow logs; they never store cycles as source of truth. The app is a static Vite build with a service worker; there is no backend.

**Tech Stack:** Vite 6, React 19, TypeScript (strict), React Router 7, sql.js, idb-keyval (or raw IndexedDB) for the SQLite ArrayBuffer, date-fns, Vitest, vite-plugin-pwa, pdf-lib. Playwright is deferred until after v1 smoke is usable on device.

**Spec:** `cycle-tracker-requirements-v1.md` (also `docs/superpowers/specs/2026-09-07-cycle-tracker-requirements.md`)

## Status (2026-09-07)

**Phase 0 is complete** on branch `feat/phase-0-walking-skeleton` (Tasks 1–16). `npm test`: 19 files, 82 tests, all passing.

| Tasks | Outcome |
|-------|---------|
| 1–8 | Domain: civil dates, infer periods, cycles, last-6 averages, predict, fertile-window math, 28-day fixture |
| 9–10 | `sql.js` + `CycleRepo`; persist ArrayBuffer to IndexedDB |
| 11–14 | Shell, onboarding, Today flow logging, month calendar (logged vs predicted) |
| 15–16 | JSON backup/restore, PWA offline shell + A2HS help |

**Locked rulings used in Phase 0**

- Ovulation estimate = `addDays(cycleStart, cycleLength - 14)` (28-day cycle starting Jan 1 → Jan 15, window Jan 10–16).
- If period days overlap the fertile window, **period wins**.
- `openMemoryDb` / `openAppDb` are async (sql.js WASM).

**Phase 1 logging (Tasks 17–19)** is on `feat/phase-1-logging` (not merged). Mucus, intercourse, symptoms/mood/notes/tags + calendar marks.

**Next:** **Task 24b** — Sunday-first calendar (overrides Task 14 Monday-first). Then 24a use-case extract, 25 Settings completeness, 26 v1 verification.

Keep `DbProvider` + `useDb()` + `log*` helpers until 24a.

Do not implement v1.1 items (exclude cycle, Clue import, PIN, multi-day paint, BBT, partner sync).

## Global Constraints

- TypeScript strict; domain functions have no React / DOM imports.
- Store calendar days as `YYYY-MM-DD` in the **local** timezone; never convert a civil date through UTC (no DST shift).
- Recompute periods/cycles from `day_log.flow`; do not persist derived cycles as source of truth.
- Averages use at most the last **6 complete** cycles; ignore the in-progress cycle.
- Default typical cycle length **28**, typical period length **5**, when fewer than 2 complete cycles exist.
- Period start = first Light-or-heavier day in a contiguous Light+ run; spotting does not start or extend a period; a full calendar day with no Light+ ends the period.
- Fertile window is a labeled **estimate** only (ovulation ≈ `cycle_length - 14`, window = ovulation−5 through ovulation+1). Do not auto-declare ovulation from mucus.
- Cervical mucus does **not** feed the prediction algorithm in v1.
- Intercourse `null` = not logged (distinct from “did not happen”). Do not force a daily “no”.
- No signup, no analytics, no third-party webfonts; self-host assets.
- Not a medical device; not birth control. UI must not promise ±1 day accuracy.
- Target: iPhone Safari Add to Home Screen, 390×844, 44px tap targets, `viewport-fit=cover`. Android must not be broken.
- English copy, metric units locked in v1.
- Event-driven logging: no mandatory daily check-in; optional daily reminder defaults **off**.

## Locked decisions (spec §7)

These were open in the spec. This plan treats them as decided so implementation is not blocked. Change them before Task 1 if you disagree.

| # | Decision | Choice | Why |
|---|----------|--------|-----|
| 1 | Persistence | `sql.js` + persist `Uint8Array` to IndexedDB, behind `CycleRepo`. Dexie only if the iOS persist spike fails. | Spec preference; SQL + Vitest stay close to real SQLite. |
| 2 | Mood vocab | `fine`, `happy`, `irritable`, `anxious`, `sad`, `sensitive` (multi-select). | Spec examples; rename via tags if needed. |
| 3 | PDF density | Single printable document: disclaimer, averages, last **6** complete cycles, current cycle, recent 31 days of logs. Not a one-page-only squeeze and not a full-history dump. | Doctor-friendly; still offline. |
| 4 | Hosting | Static Vite build. Deploy target is GitHub Pages (or any static host). No custom domain required for v1. | App must not require an API. |
| 5 | Pain intensity | Ship `none / mild / moderate / severe` on headache, bloating, cramps. | Spec: include if it stays simple. |
| 6 | Mucus sensation | **v1.1.** Column may exist unused; no UI in v1. | Keeps Today uncluttered. |
| 7 | PDF intercourse | **Include by default**; Settings toggle `omitIntercourseFromPdf` (default `false`). | Spec: clinician TTC context, opt-out for visits. |

v1.1 items (exclude cycle, Clue import, PIN, multi-day paint, BBT, partner sync) are **out of this plan**. Do not implement them.

## File structure

Greenfield repo. Create files in the task that first needs them.

```
package.json
vite.config.ts
vitest.config.ts
tsconfig.json
tsconfig.app.json
tsconfig.node.json
index.html
public/
  apple-touch-icon.png          # 180×180
  pwa-192.png
  pwa-512.png
src/
  main.tsx
  App.tsx
  index.css
  vite-env.d.ts
  domain/
    types.ts                    # IsoDate, Flow, DayLog, Period, Cycle, Prediction, Phase, Meta, CustomTag
    dates.ts                    # civil-date arithmetic, no TZ drift
    inferPeriods.ts
    buildCycles.ts
    averages.ts
    predict.ts
    fertileWindow.ts
    phaseForDate.ts
    insights.ts                 # frequency-by-phase, mucus/intercourse summaries
    index.ts
  storage/
    schema.ts                   # SQL DDL + SCHEMA_VERSION
    sqlite.ts                   # init sql.js, load/save ArrayBuffer
    persist.ts                  # IndexedDB get/set of the db bytes
    repo.ts                     # CycleRepo: days, meta, tags
  export/
    json.ts                     # versioned backup + restore
    csv.ts
    pdf.ts
  ui/
    theme.css                   # Clue-like: clean, clinical, not default pink
    AppShell.tsx
    Nav.tsx
    DisclaimerBanner.tsx
    onboarding/OnboardingPage.tsx
    today/TodayPage.tsx
    today/FlowPicker.tsx
    today/MucusPicker.tsx
    today/IntercourseFields.tsx
    today/SymptomChips.tsx
    today/TagField.tsx
    calendar/CalendarPage.tsx
    calendar/MonthGrid.tsx
    calendar/DayCell.tsx
    insights/InsightsPage.tsx
    settings/SettingsPage.tsx
    settings/InstallHelp.tsx
    reminders/UpcomingBanner.tsx
  pwa/installHint.ts
tests/
  domain/dates.test.ts
  domain/inferPeriods.test.ts
  domain/buildCycles.test.ts
  domain/averages.test.ts
  domain/predict.test.ts
  domain/fertileWindow.test.ts
  domain/phaseForDate.test.ts
  domain/insights.test.ts
  storage/repo.test.ts
  export/json.test.ts
  export/csv.test.ts
  fixtures/cycles.ts
```

**Unit boundaries**

- `domain/*` — pure functions; Vitest only; this is the correctness core.
- `storage/*` — SQLite + persist; implements `CycleRepo`; tests run in Node against sql.js (no IndexedDB required in unit tests).
- `export/*` — serialize from domain+repo snapshots; no UI.
- `ui/*` — screens consume `CycleRepo` + domain functions. No cycle math in components.

---

# Phase 0 — Walking skeleton ✅ complete

Deliverable: installable (or at least offline-capable) app where she onboards, logs flow, sees inferred period + next-period prediction on a month calendar, and downloads a JSON backup. Data survives refresh.

**Done.** See Status above. Remaining work starts at Phase 1 Task 17.

---

### Task 1: Scaffold Vite + React + TypeScript + Vitest

**Files:**
- Create: `package.json`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts`

**Interfaces:**
- Consumes: nothing
- Produces: `npm test` (Vitest) and `npm run dev` (Vite) work; `strict: true`

- [ ] **Step 1: Scaffold the app**

```bash
npm create vite@latest . -- --template react-ts
```

If the directory is not empty (the requirements markdown is already here), initialize `package.json` by hand instead of `create vite`, then add:

- `react`, `react-dom`, `react-router`
- `vite`, `@vitejs/plugin-react`, `typescript`, `vitest`
- `date-fns`, `sql.js`, `idb-keyval`, `vite-plugin-pwa`
- Add `pdf-lib` in Task 24 only (YAGNI)

Set `package.json` scripts:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 2: Enable TypeScript strict**

`tsconfig.app.json` must include `"strict": true`, `"noUncheckedIndexedAccess": true`, `"exactOptionalPropertyTypes": true`.

- [ ] **Step 3: Write a smoke test so Vitest is proven**

Create `tests/domain/dates.test.ts` with a placeholder that will be replaced in Task 2:

```ts
import { describe, it, expect } from 'vitest';

describe('vitest harness', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 4: Run tests and typecheck**

Run: `npm test`  
Expected: PASS

Run: `npx tsc -b --pretty false`  
Expected: exit 0

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json vite.config.ts vitest.config.ts tsconfig*.json index.html src tests
git commit -m "chore: scaffold vite react ts vitest"
```

---

### Task 2: Civil dates (`IsoDate`) with no timezone drift

**Files:**
- Create: `src/domain/types.ts`, `src/domain/dates.ts`
- Modify: `tests/domain/dates.test.ts` (replace harness)

**Interfaces:**
- Consumes: nothing
- Produces:

```ts
/** Brand: local calendar day YYYY-MM-DD. Never a UTC instant. */
export type IsoDate = string & { readonly __isoDate: unique symbol };

export function parseIsoDate(s: string): IsoDate; // throws if not /^\d{4}-\d{2}-\d{2}$/
export function todayLocal(now?: Date): IsoDate;
export function addDays(date: IsoDate, days: number): IsoDate;
export function diffDays(a: IsoDate, b: IsoDate): number; // b - a in civil days
export function compareIso(a: IsoDate, b: IsoDate): number;
export function isValidIsoDate(s: string): s is IsoDate;
```

Implementation **must not** use `new Date(iso)` (that is UTC midnight and shifts the civil day west of UTC). Parse `YYYY`, `MM`, `DD` as integers and use `Date.UTC` only as an epoch counter for day arithmetic, or use date-fns `parseISO` + local calendar getters. Round-trip tests around DST (e.g. US spring-forward) must keep the civil date stable.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { parseIsoDate, addDays, diffDays, todayLocal } from '../../src/domain/dates';

describe('dates', () => {
  it('parses YYYY-MM-DD', () => {
    expect(parseIsoDate('2026-03-08')).toBe('2026-03-08');
  });

  it('rejects non-dates', () => {
    expect(() => parseIsoDate('2026-3-8')).toThrow();
    expect(() => parseIsoDate('2026-03-08T00:00:00Z')).toThrow();
  });

  it('adds days across month and DST spring-forward', () => {
    // US DST 2026-03-08; civil dates must not skip or duplicate
    expect(addDays(parseIsoDate('2026-03-07'), 1)).toBe('2026-03-08');
    expect(addDays(parseIsoDate('2026-03-08'), 1)).toBe('2026-03-09');
    expect(diffDays(parseIsoDate('2026-03-07'), parseIsoDate('2026-03-09'))).toBe(2);
  });

  it('todayLocal uses local Y-M-D not UTC', () => {
    const now = new Date(2026, 0, 1, 0, 30, 0); // local Jan 1 00:30
    expect(todayLocal(now)).toBe('2026-01-01');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/domain/dates.test.ts`  
Expected: FAIL (module not found)

- [ ] **Step 3: Implement `types.ts` + `dates.ts` minimally**

Keep `IsoDate` as a branded string. `addDays` / `diffDays` operate on a day number:

```ts
function toDayNumber(d: IsoDate): number {
  const y = Number(d.slice(0, 4));
  const m = Number(d.slice(5, 7));
  const day = Number(d.slice(8, 10));
  return Math.floor(Date.UTC(y, m - 1, day) / 86_400_000);
}
```

Reconstruct with `new Date(dayNumber * 86_400_000)` **UTC getters** (`getUTCFullYear/Month/Date`), then pad. Do not use local getters on that Date.

- [ ] **Step 4: Run tests**

Run: `npx vitest run tests/domain/dates.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/domain/types.ts src/domain/dates.ts tests/domain/dates.test.ts
git commit -m "feat: civil IsoDate helpers without TZ drift"
```

---

### Task 3: Infer periods from flow logs

**Files:**
- Modify: `src/domain/types.ts`
- Create: `src/domain/inferPeriods.ts`, `tests/domain/inferPeriods.test.ts`

**Interfaces:**
- Consumes: `IsoDate`, `addDays`, `diffDays`, `compareIso`
- Produces:

```ts
export type Flow = 'spotting' | 'light' | 'medium' | 'heavy' | 'super_heavy';

export type Period = {
  start: IsoDate;          // first Light+ day
  end: IsoDate;            // last Light+ day in this run
  length: number;          // count of Light+ days (not spotting, not calendar span)
};

export function isPeriodFlow(flow: Flow): boolean; // light | medium | heavy | super_heavy

export function inferPeriods(
  flowByDate: ReadonlyMap<IsoDate, Flow>,
): Period[];
```

Rules (copy into tests):
- Sort dates ascending.
- A period starts on a Light+ day that is not a continuation of an open period.
- A period stays open while the next calendar day is Light+.
- Spotting does not start a period and does not keep a period open.
- A calendar day with no Light+ (missing log, or spotting only) closes the previous period on the last Light+ day.
- Light, spotting, light → **two** periods.
- Consecutive Light+ days → one period.
- Empty map → `[]`.

- [ ] **Step 1: Write the failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { inferPeriods, type Flow } from '../../src/domain/inferPeriods';
import type { IsoDate } from '../../src/domain/types';

function flows(entries: Array<[string, Flow]>): Map<IsoDate, Flow> {
  return new Map(entries.map(([d, f]) => [parseIsoDate(d), f]));
}

describe('inferPeriods', () => {
  it('returns empty for no flow', () => {
    expect(inferPeriods(new Map())).toEqual([]);
  });

  it('spotting does not start a period', () => {
    expect(inferPeriods(flows([['2026-01-01', 'spotting']]))).toEqual([]);
  });

  it('single light day is a 1-day period', () => {
    expect(inferPeriods(flows([['2026-01-01', 'light']]))).toEqual([
      { start: '2026-01-01', end: '2026-01-01', length: 1 },
    ]);
  });

  it('contiguous light+ is one period; spotting after does not extend', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'medium'],
        ['2026-01-02', 'light'],
        ['2026-01-03', 'spotting'],
      ]),
    );
    expect(p).toEqual([{ start: '2026-01-01', end: '2026-01-02', length: 2 }]);
  });

  it('a gap day of spotting splits two periods', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'light'],
        ['2026-01-02', 'spotting'],
        ['2026-01-03', 'light'],
      ]),
    );
    expect(p).toHaveLength(2);
    expect(p[0]?.start).toBe('2026-01-01');
    expect(p[1]?.start).toBe('2026-01-03');
  });

  it('a missing day between light+ splits two periods', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'heavy'],
        ['2026-01-03', 'heavy'],
      ]),
    );
    expect(p).toHaveLength(2);
  });

  it('counts only light+ days in length', () => {
    const p = inferPeriods(
      flows([
        ['2026-01-01', 'light'],
        ['2026-01-02', 'super_heavy'],
        ['2026-01-03', 'medium'],
      ]),
    );
    expect(p[0]?.length).toBe(3);
  });
});
```

- [ ] **Step 2: Run to verify fail**

Run: `npx vitest run tests/domain/inferPeriods.test.ts`  
Expected: FAIL

- [ ] **Step 3: Implement `inferPeriods`**

Walk sorted Light+ dates. Start a run on the first; if `diffDays(prevLightPlus, current) === 1`, extend `end` and increment `length`; else push the run and start a new one. Ignore spotting keys entirely when determining runs (they only matter in that they are *not* Light+ and therefore cannot bridge a gap).

- [ ] **Step 4: Run tests — expect PASS**
- [ ] **Step 5: Commit**

```bash
git add src/domain/inferPeriods.ts src/domain/types.ts tests/domain/inferPeriods.test.ts
git commit -m "feat: infer periods from flow; spotting does not start or extend"
```

---

### Task 4: Build cycles from periods

**Files:**
- Create: `src/domain/buildCycles.ts`, `tests/domain/buildCycles.test.ts`
- Modify: `src/domain/types.ts` if `Cycle` is not there yet

**Interfaces:**
- Consumes: `Period`, `addDays`, `diffDays`
- Produces:

```ts
export type Cycle = {
  start: IsoDate;                 // period start
  periodLength: number;           // Light+ count
  cycleLength: number | null;     // null if in progress (no following period)
  endExclusive: IsoDate | null;   // next period start, or null
};

export function buildCycles(periods: Period[]): Cycle[];
```

A cycle starts on a period start and ends the day before the next period start. `cycleLength = diffDays(start, nextStart)`. The last period produces an in-progress cycle with `cycleLength: null`.

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { buildCycles } from '../../src/domain/buildCycles';

describe('buildCycles', () => {
  it('empty periods → empty cycles', () => {
    expect(buildCycles([])).toEqual([]);
  });

  it('one period is an in-progress cycle', () => {
    const c = buildCycles([
      { start: parseIsoDate('2026-01-01'), end: parseIsoDate('2026-01-05'), length: 5 },
    ]);
    expect(c).toEqual([
      {
        start: '2026-01-01',
        periodLength: 5,
        cycleLength: null,
        endExclusive: null,
      },
    ]);
  });

  it('two periods: first is complete length 28', () => {
    const c = buildCycles([
      { start: parseIsoDate('2026-01-01'), end: parseIsoDate('2026-01-05'), length: 5 },
      { start: parseIsoDate('2026-01-29'), end: parseIsoDate('2026-02-02'), length: 4 },
    ]);
    expect(c[0]?.cycleLength).toBe(28);
    expect(c[0]?.endExclusive).toBe('2026-01-29');
    expect(c[1]?.cycleLength).toBeNull();
  });
});
```

- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement `buildCycles`**
- [ ] **Step 4: Run — expect PASS**
- [ ] **Step 5: Commit**

```bash
git add src/domain/buildCycles.ts src/domain/types.ts tests/domain/buildCycles.test.ts
git commit -m "feat: build cycles from inferred periods"
```

---

### Task 5: Averages of last 6 complete cycles

**Files:**
- Create: `src/domain/averages.ts`, `tests/domain/averages.test.ts`

**Interfaces:**
- Consumes: `Cycle`
- Produces:

```ts
export type Averages = {
  cycleLength: number | null;   // mean of complete cycle lengths; null if none
  periodLength: number | null;
  sampleSize: number;           // 0..6
  recentCycleLengths: number[]; // oldest→newest, at most 6
};

export function averages(cycles: Cycle[], maxComplete = 6): Averages;
```

Ignore in-progress (`cycleLength === null`). Use at most the last `maxComplete` complete cycles. Mean is a real number (prediction will `Math.round` later). Empty → all nulls, `sampleSize: 0`, `recentCycleLengths: []`.

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { averages } from '../../src/domain/averages';
import type { Cycle } from '../../src/domain/buildCycles';

function complete(start: string, cycleLength: number, periodLength = 5): Cycle {
  return {
    start: parseIsoDate(start),
    periodLength,
    cycleLength,
    endExclusive: parseIsoDate('2099-01-01'),
  };
}

describe('averages', () => {
  it('ignores in-progress and empty', () => {
    expect(averages([{ start: parseIsoDate('2026-01-01'), periodLength: 5, cycleLength: null, endExclusive: null }])).toMatchObject({
      cycleLength: null,
      sampleSize: 0,
    });
  });

  it('uses at most last 6 complete cycles', () => {
    const cycles = [28, 28, 28, 28, 28, 28, 40].map((len, i) =>
      complete(`2020-01-0${i + 1}`, len),
    );
    // 7 complete; drop the oldest 28, remaining mean includes 40
    const a = averages(cycles);
    expect(a.sampleSize).toBe(6);
    expect(a.recentCycleLengths).toEqual([28, 28, 28, 28, 28, 40]);
    expect(a.cycleLength).toBeCloseTo((28 * 5 + 40) / 6);
  });
});
```

Build the seven complete cycles with `addDays(parseIsoDate('2020-01-01'), i * 30)` so dates stay valid.

- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run — expect PASS**
- [ ] **Step 5: Commit**

```bash
git add src/domain/averages.ts tests/domain/averages.test.ts
git commit -m "feat: averages from last 6 complete cycles"
```

---

### Task 6: Predict next period

**Files:**
- Create: `src/domain/predict.ts`, `tests/domain/predict.test.ts`

**Interfaces:**
- Consumes: `IsoDate`, `addDays`, `Averages`
- Produces:

```ts
export type OnboardingDefaults = {
  typicalCycleLength: number; // default 28
  typicalPeriodLength: number; // default 5
};

export type Prediction = {
  periodStart: IsoDate;
  periodEndInclusive: IsoDate; // start + round(periodLength) - 1
  cycleLengthUsed: number;
  periodLengthUsed: number;
  usedHistory: boolean;        // false when falling back to typical lengths
};

export function predict(args: {
  lastPeriodStart: IsoDate;
  averages: Averages;
  defaults: OnboardingDefaults;
}): Prediction;
```

`predicted_period_start = lastPeriodStart + round(average_cycle_length)`. If `averages.sampleSize < 2`, use `defaults.typicalCycleLength` / `typicalPeriodLength` and `usedHistory: false`. Period duration window uses `round(average period length)` (or typical 5).

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { predict } from '../../src/domain/predict';

const defaults = { typicalCycleLength: 28, typicalPeriodLength: 5 };

describe('predict', () => {
  it('falls back to defaults with <2 complete cycles', () => {
    const p = predict({
      lastPeriodStart: parseIsoDate('2026-01-01'),
      averages: { cycleLength: 30, periodLength: 4, sampleSize: 1, recentCycleLengths: [30] },
      defaults,
    });
    expect(p.periodStart).toBe('2026-01-29');
    expect(p.usedHistory).toBe(false);
    expect(p.periodEndInclusive).toBe('2026-02-02');
  });

  it('uses rounded historical average with 2+ cycles', () => {
    const p = predict({
      lastPeriodStart: parseIsoDate('2026-01-01'),
      averages: { cycleLength: 29.4, periodLength: 4.6, sampleSize: 2, recentCycleLengths: [28, 30.8] },
      defaults,
    });
    expect(p.cycleLengthUsed).toBe(29);
    expect(p.periodStart).toBe('2026-01-30');
    expect(p.periodLengthUsed).toBe(5);
    expect(p.usedHistory).toBe(true);
  });
});
```

- [ ] **Step 2–4: Fail, implement, pass**
- [ ] **Step 5: Commit**

```bash
git add src/domain/predict.ts tests/domain/predict.test.ts
git commit -m "feat: predict next period from averages or onboarding defaults"
```

---

### Task 7: Fertile window + cycle phase

**Files:**
- Create: `src/domain/fertileWindow.ts`, `src/domain/phaseForDate.ts`
- Create: `tests/domain/fertileWindow.test.ts`, `tests/domain/phaseForDate.test.ts`

**Interfaces:**
- Consumes: `IsoDate`, `addDays`, `diffDays`, `Cycle`, `Prediction` (for in-progress cycle length)
- Produces:

```ts
export type FertileWindow = {
  ovulationEstimate: IsoDate;
  start: IsoDate;
  end: IsoDate; // inclusive
};

export function fertileWindow(cycleStart: IsoDate, cycleLength: number): FertileWindow;
// ovulation = cycleStart + (cycleLength - 14)
// window = ovulation-5 .. ovulation+1 inclusive

export type Phase = 'period' | 'follicular' | 'fertile' | 'luteal';

export function phaseForDate(args: {
  date: IsoDate;
  cycleStart: IsoDate;
  periodLength: number;       // Light+ count used as period phase length
  cycleLength: number;        // complete or predicted
  fertile: FertileWindow;
}): Phase;
```

Phase rules:
- `period`: `date` in `[cycleStart, addDays(cycleStart, periodLength - 1)]`
- `fertile`: `date` in `[fertile.start, fertile.end]` (fertile wins over follicular/luteal if overlap)
- `follicular`: after period, before fertile start
- `luteal`: after fertile end, before next cycle start

Document in a code comment: this is a calendar estimate, not observed ovulation.

- [ ] **Step 1: Write failing tests**

```ts
import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { fertileWindow } from '../../src/domain/fertileWindow';
import { phaseForDate } from '../../src/domain/phaseForDate';

describe('fertileWindow', () => {
  it('28-day cycle: ovulation day 14, window days 9–15', () => {
    const w = fertileWindow(parseIsoDate('2026-01-01'), 28);
    expect(w.ovulationEstimate).toBe('2026-01-14'); // day 14 = start + 13
    expect(w.start).toBe('2026-01-09');
    expect(w.end).toBe('2026-01-15');
  });
});
```

Clarify day indexing in the implementation: “cycle day 1” = `cycleStart`. Ovulation ≈ `cycleLength - 14` days **from cycle start**, i.e. cycle day `(cycleLength - 14)` if 1-indexed, which is `addDays(cycleStart, cycleLength - 14 - 1)` = `addDays(cycleStart, cycleLength - 15)`? Spec: “Assume ovulation ≈ `cycle_length - 14` days from cycle start”. That reads as offset `cycle_length - 14` (0-indexed offset), so for 28: offset 14 → `addDays(start, 14)` = Jan 15 if start is Jan 1.

**Lock this:** treat “days from cycle start” as an offset, not 1-based cycle-day. `ovulationEstimate = addDays(cycleStart, cycleLength - 14)`. For 28-day: Jan 1 + 14 = **Jan 15**. Window Jan 10–Jan 16. Put **that** in the test (replace the example above). Add a comment in `fertileWindow.ts` quoting the spec sentence so nobody “fixes” it to 1-based later.

Also test: fertile window is a range object, never a single timestamp.

`phaseForDate` tests: period days, a mid-follicular day, a fertile day, a luteal day.

- [ ] **Step 2–4: Fail, implement, pass**
- [ ] **Step 5: Commit**

```bash
git add src/domain/fertileWindow.ts src/domain/phaseForDate.ts tests/domain/fertileWindow.test.ts tests/domain/phaseForDate.test.ts
git commit -m "feat: calendar fertile window estimate and cycle phases"
```

---

### Task 8: Domain barrel + fixture set for a regular 28-day user

**Files:**
- Create: `src/domain/index.ts`, `tests/fixtures/cycles.ts`
- Create: `tests/domain/regularCycle.integration.test.ts`

**Interfaces:**
- Produces: `src/domain/index.ts` re-exports all domain functions. Fixture `regularSixCyclesFlow()` returns a `Map<IsoDate, Flow>` of six 5-day medium periods spaced 28 days, plus current cycle in progress.

- [ ] **Step 1: Write an integration-style domain test**

Pipe fixture → `inferPeriods` → `buildCycles` → `averages` → `predict`. Assert next period is last start + 28, sampleSize 6, and fertile window sits 14 days after current cycle start (using the locked offset).

- [ ] **Step 2–4: Fail if barrel missing, implement barrel + fixture, pass**
- [ ] **Step 5: Commit**

```bash
git add src/domain/index.ts tests/fixtures/cycles.ts tests/domain/regularCycle.integration.test.ts
git commit -m "test: regular 28-day fixture through full domain pipeline"
```

---

### Task 9: SQLite schema, in-memory db, repository

**Files:**
- Create: `src/storage/schema.ts`, `src/storage/sqlite.ts`, `src/storage/repo.ts`, `tests/storage/repo.test.ts`

**Interfaces:**
- Consumes: domain types (`IsoDate`, `Flow`, `DayLog`, `Meta`, `CustomTag`) defined in `src/domain/types.ts` (move `DayLog` / `Meta` / `CustomTag` there so `insights.ts` never imports `storage`).
- Produces: `SCHEMA_VERSION`, `openMemoryDb()`, `createRepo(db): CycleRepo`

```ts
export const SCHEMA_VERSION = 1;

// These types live in src/domain/types.ts — shown here so the schema matches.
export type DayLog = {
  date: IsoDate;
  flow: Flow | null;
  mucus: 'none' | 'sticky' | 'creamy' | 'watery' | 'egg_white' | null;
  mucusSensation: 'dry' | 'damp' | 'wet' | 'slippery' | null; // unused in v1 UI
  intercourse: number | null; // null = not logged; 1 or 2 means yes (2 = 2+)
  intercourseProtection: 'none' | 'condom' | 'other' | null;
  symptoms: Array<{ id: string; intensity?: 'none' | 'mild' | 'moderate' | 'severe' }>;
  tags: string[];
  note: string;
  updatedAt: string; // ISO timestamp
};

export type Meta = {
  schemaVersion: number;
  createdAt: string;
  typicalCycleLength: number;
  typicalPeriodLength: number;
  lastPeriodOnboarding: IsoDate | null;
  omitIntercourseFromPdf: boolean;
  visibleSymptomIds: string[] | null; // null = all defaults visible
  notificationPeriodReminder: boolean;
  notificationDailyLog: boolean; // default false
};

export type CustomTag = { id: string; label: string; archived: boolean };

export type CycleRepo = {
  getMeta(): Meta;
  setMeta(patch: Partial<Omit<Meta, 'schemaVersion' | 'createdAt'>>): void;
  getDay(date: IsoDate): DayLog | null;
  upsertDay(log: DayLog): void;
  deleteDay(date: IsoDate): void;
  listDays(from: IsoDate, to: IsoDate): DayLog[];
  listFlowByDate(): Map<IsoDate, Flow>; // skip null flow
  listTags(): CustomTag[];
  upsertTag(tag: CustomTag): void;
  exportAll(): { meta: Meta; days: DayLog[]; tags: CustomTag[] };
  replaceAll(data: { meta: Meta; days: DayLog[]; tags: CustomTag[] }): void;
};
```

SQL (in `schema.ts`):

```sql
CREATE TABLE IF NOT EXISTS meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  schema_version INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  typical_cycle_length INTEGER NOT NULL,
  typical_period_length INTEGER NOT NULL,
  last_period_onboarding TEXT,
  omit_intercourse_from_pdf INTEGER NOT NULL DEFAULT 0,
  visible_symptom_ids TEXT,
  notification_period_reminder INTEGER NOT NULL DEFAULT 0,
  notification_daily_log INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS day_log (
  date TEXT PRIMARY KEY,
  flow TEXT,
  mucus TEXT,
  mucus_sensation TEXT,
  intercourse INTEGER,
  intercourse_protection TEXT,
  symptoms TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_tag (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  archived INTEGER NOT NULL DEFAULT 0
);
```

`sqlite.ts` exports `openMemoryDb(): { db, repo }` for tests (no IndexedDB). Persistence wiring is Task 10.

Default meta on first open: `typicalCycleLength: 28`, `typicalPeriodLength: 5`, `omitIntercourseFromPdf: false`, `notificationDailyLog: false`.

- [ ] **Step 1: Write failing repo tests** (Node + sql.js)

Cover: upsert/get day, `listFlowByDate` omits null/spotting-only as stored but includes spotting (spotting is a Flow), delete, meta patch, JSON round-trip of symptoms/tags, `replaceAll`.

- [ ] **Step 2: Run — expect FAIL**
- [ ] **Step 3: Implement schema + `openMemoryDb` + `createRepo(db)`**
- [ ] **Step 4: Run — expect PASS**
- [ ] **Step 5: Commit**

```bash
git add src/storage tests/storage/repo.test.ts
git commit -m "feat: sqlite schema and cycle repository"
```

---

### Task 10: Persist sql.js bytes to IndexedDB (with Node-safe skip)

**Files:**
- Create: `src/storage/persist.ts`, `src/storage/openAppDb.ts`

**Interfaces:**
- Produces:

```ts
export async function loadDbBytes(): Promise<Uint8Array | null>;
export async function saveDbBytes(bytes: Uint8Array): Promise<void>;
export async function openAppDb(): Promise<CycleRepo>;
```

`openAppDb`: init sql.js WASM, `loadDbBytes`, if present `new SQL.Database(bytes)` else empty + `CREATE` + insert default meta. Wrap repo `upsert*` to `db.export()` and `saveDbBytes` (debounce ~200ms).

For Vitest, do not hit IndexedDB. Tests already use `openMemoryDb`. Manual check: in browser, upsert a day, refresh, data remains.

If iOS Safari loses the ArrayBuffer across A2HS restarts during device QA, switch `persist.ts` only — keep `CycleRepo`. Do not leak IndexedDB into UI.

- [ ] **Step 1: Implement persist + `openAppDb`**
- [ ] **Step 2: Manual verify in `npm run dev`** (tiny throwaway button OK if deleted before commit; better: Settings will expose this in Task 13 via JSON export)
- [ ] **Step 3: Commit**

```bash
git add src/storage/persist.ts src/storage/openAppDb.ts
git commit -m "feat: persist sqlite arraybuffer to indexeddb"
```

---

### Task 11: App shell, router, Clue-like theme

**Files:**
- Create: `src/ui/theme.css`, `src/ui/AppShell.tsx`, `src/ui/Nav.tsx`, `src/ui/DisclaimerBanner.tsx`
- Modify: `src/App.tsx`, `src/main.tsx`, `src/index.css`, `index.html`

**Interfaces:**
- Routes: `/onboarding`, `/today`, `/calendar`, `/insights`, `/settings`
- Bottom nav on all routes except onboarding: Today, Calendar, Insights, Settings
- Redirect `/` → `/today` if meta has `lastPeriodOnboarding`, else `/onboarding`
- `index.html` viewport: `width=device-width, initial-scale=1, viewport-fit=cover`
- Theme: off-white background, dark text, one accent (deep teal or ink, **not** default pink), 44px min tap targets, safe-area padding

Disclaimer string (spec §8), shown compact on Insights and Settings; not a blocking modal every launch:

> This app helps you log cycles and estimate upcoming periods and fertile days from your own history. It is not a medical device and is not birth control. Estimates can be wrong. Talk to a clinician about fertility and health concerns.

- [ ] **Step 1: Implement shell with placeholder pages** (`<h1>Today</h1>` etc.)
- [ ] **Step 2: Visual check at 390×844** (browser devtools). Nav reachable above home indicator.
- [ ] **Step 3: Commit**

```bash
git add src/App.tsx src/main.tsx src/index.css src/ui index.html
git commit -m "feat: app shell, routes, clinical theme, disclaimer copy"
```

---

### Task 12: Onboarding — last period + typical lengths

**Files:**
- Create: `src/ui/onboarding/OnboardingPage.tsx`

**Interfaces:**
- Form: date of last period start (required, `type=date`), typical cycle length (number, default 28, min 15 max 60), typical period length (number, default 5, min 1 max 15)
- On submit: `setMeta({ lastPeriodOnboarding, typicalCycleLength, typicalPeriodLength })`. Also write a `DayLog` for that date with `flow: 'medium'` if no flow exists (so inference has a period start). Do **not** invent the rest of the bleed; user can backfill on the calendar.
- Navigate to `/today`

- [ ] **Step 1: Implement the page wired to `CycleRepo` via React context** (`DbProvider` in `main.tsx` holding the opened repo)
- [ ] **Step 2: Manual: fresh DB → onboarding → refresh still skips onboarding**
- [ ] **Step 3: Commit**

```bash
git add src/ui/onboarding src/main.tsx
git commit -m "feat: onboarding last period and typical lengths"
```

---

### Task 13: Today — log flow for a selected date

**Files:**
- Create: `src/ui/today/TodayPage.tsx`, `src/ui/today/FlowPicker.tsx`

**Interfaces:**
- Selected date defaults to `todayLocal()`. Prev/next day controls; label “Today” when appropriate. No future-date restriction needed; allow yesterday/backfill.
- Flow chips: Spotting, Light, Medium, Heavy, Super heavy, plus Clear.
- Save is implicit on chip tap (`upsertDay` merge: preserve other fields when those exist later).
- Show current cycle day number if a last period exists: `diffDays(lastPeriodStart, selected) + 1`.

- [ ] **Step 1: Implement FlowPicker + TodayPage (flow only)**
- [ ] **Step 2: Manual: tap Medium on today, refresh, chip still selected; change date, log Light, both persist**
- [ ] **Step 3: Commit**

```bash
git add src/ui/today
git commit -m "feat: today screen flow logging"
```

---

### Task 14: Calendar month — logged flow, predicted period, cycle day

**Files:**
- Create: `src/ui/calendar/CalendarPage.tsx`, `src/ui/calendar/MonthGrid.tsx`, `src/ui/calendar/DayCell.tsx`

**Interfaces:**
- Month grid (Sun–Sat or Mon–Sun; pick **Monday-first** to match common EU/metric user; document in Settings later if needed).
- Logged Light+ : **solid** fill (one color).
- Spotting: lighter/smaller mark, not the same as Light+.
- Predicted period days (from `predict`, not overlapping already-logged Light+): **outline** only. Do not use color alone — also a pattern or label “predicted”.
- Tapping a day navigates to `/today?date=YYYY-MM-DD` (Today reads the query param).
- Month prev/next.

Compute: `listFlowByDate()` → `inferPeriods` → `buildCycles` → `averages` → `predict` using last period start (last inferred period, or onboarding date).

- [ ] **Step 1: Implement month grid + DayCell marks for flow + predicted period**
- [ ] **Step 2: Manual: onboard Jan 1, log 5 days, calendar shows solid bleed + outlined next period ~28 days later**
- [ ] **Step 3: Commit**

```bash
git add src/ui/calendar
git commit -m "feat: calendar month with logged vs predicted period"
```

---

### Task 15: JSON export and restore

**Files:**
- Create: `src/export/json.ts`, `tests/export/json.test.ts`
- Modify: `src/ui/settings/SettingsPage.tsx` (create if placeholder)

**Interfaces:**

```ts
export const BACKUP_FORMAT = 'cycle-tracker-backup';
export const BACKUP_VERSION = 1;

export type BackupFile = {
  format: 'cycle-tracker-backup';
  version: 1;
  exportedAt: string;
  meta: Meta;
  days: DayLog[];
  tags: CustomTag[];
};

export function serializeBackup(data: CycleRepo['exportAll'] extends () => infer R ? R : never): string;
export function parseBackup(json: string): BackupFile; // throws on bad format/version
```

Settings: button “Download backup (JSON)” → `Blob` + `<a download>`. Button “Restore backup” → file input → confirm destructive replace → `replaceAll`.

- [ ] **Step 1: Failing tests for serialize/parse, reject garbage, reject wrong format**
- [ ] **Step 2–4: Implement, pass tests, wire Settings buttons**
- [ ] **Step 5: Commit**

```bash
git add src/export/json.ts tests/export/json.test.ts src/ui/settings
git commit -m "feat: versioned JSON backup and restore"
```

---

### Task 16: PWA shell — offline after first load

**Files:**
- Modify: `vite.config.ts`, `index.html`
- Create: `public/apple-touch-icon.png`, `public/pwa-192.png`, `public/pwa-512.png` (simple geometric mark, clinical, not a uterus clip-art)
- Create: `src/ui/settings/InstallHelp.tsx`

**Interfaces:**
- `vite-plugin-pwa`: `registerType: 'autoUpdate'`, `manifest`: name “Cycle Tracker”, short_name “Cycles”, `display: 'standalone'`, `start_url: '/'` (App redirect sends onboarded users to last path in `sessionStorage`, else `/today`), theme color matching CSS
- Apple: `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`, `apple-mobile-web-app-capable`
- InstallHelp copy: Safari Share → Add to Home Screen. Show this sheet once (localStorage flag) when `display-mode` is not standalone.
- Document in Settings: iOS push is limited; reminders may only appear in-app (Task 23).

- [ ] **Step 1: Add plugin + icons + install help**
- [ ] **Step 2: `npm run build && npm run preview`, DevTools Application → service worker, offline toggle, app still loads**
- [ ] **Step 3: Commit**

```bash
git add vite.config.ts index.html public src/ui/settings/InstallHelp.tsx src/pwa
git commit -m "feat: pwa offline shell and add-to-home-screen help"
```

**Phase 0 exit criteria:** domain tests green; onboard → log flow → calendar prediction → JSON backup → refresh/offline still works. **Met** (automated tests + CDP checks during Tasks 12–16; real iPhone A2HS still a device QA item in Task 28).

---

# Phase 1 — Daily usable (v1) ← next

Deliverable: mucus, intercourse, curated symptoms, notes, tags, fertile window + marks on calendar, basic insights, CSV + PDF, reminder banner, customize chips.

Tasks 17–19 done on `feat/phase-1-logging`. Next implementable task: **20**. Use-case extraction is Task 25a, after reminders, not before.

---

### Task 17: Cervical mucus logging + calendar mark

**Files:**
- Create: `src/ui/today/MucusPicker.tsx`
- Modify: `src/ui/today/TodayPage.tsx`, `src/ui/calendar/DayCell.tsx`

**Interfaces:**
- One primary observation per day: None/dry, Sticky, Creamy, Watery, Egg-white. Clearing to empty (`null`) is allowed and means **not recorded**, not dry. Selecting `none` stores `'none'`.
- Hint under control: “Egg-white / stretchy is typically associated with the fertile window.”
- Calendar: small distinct mark if mucus is non-null; **stronger** mark for `egg_white`.
- Do not change `predict` / `fertileWindow`.

No mucus sensation UI.

- [ ] **Step 1: Implement picker + persist via existing `DayLog.mucus`**
- [ ] **Step 2: Manual: log egg-white, calendar shows stronger mark; clear mucus, mark gone; `none` still shows a (weak) mark**
- [ ] **Step 3: Commit**

```bash
git add src/ui/today/MucusPicker.tsx src/ui/today/TodayPage.tsx src/ui/calendar/DayCell.tsx
git commit -m "feat: cervical mucus logging and calendar marks"
```

---

### Task 18: Intercourse logging + calendar mark

**Files:**
- Create: `src/ui/today/IntercourseFields.tsx`
- Modify: Today + DayCell

**Interfaces:**
- Toggle: not logged ↔ yes. Yes defaults `intercourse: 1`, `intercourseProtection: 'none'` (TTC default).
- Optional: protection chips none / condom / other; count 1 / 2+.
- No orgasm/positions/partner.
- Calendar: small discrete mark, readable next to flow and mucus (icon or corner dot, not color-only).

- [ ] **Step 1: Implement + persist**
- [ ] **Step 2: Manual: yes + condom, refresh, still there; toggle off stores `intercourse: null` and clears protection**
- [ ] **Step 3: Commit**

```bash
git add src/ui/today/IntercourseFields.tsx src/ui/today/TodayPage.tsx src/ui/calendar/DayCell.tsx
git commit -m "feat: intercourse logging and calendar mark"
```

---

### Task 19: Symptoms, mood, notes, custom tags

**Files:**
- Create: `src/ui/today/SymptomChips.tsx`, `src/ui/today/TagField.tsx`
- Modify: TodayPage
- Create: `src/domain/catalog.ts`

**Interfaces:**

```ts
export const PAIN_IDS = ['headache', 'bloating', 'cramps'] as const;
export const MOOD_IDS = ['fine', 'happy', 'irritable', 'anxious', 'sad', 'sensitive'] as const;
export type Intensity = 'none' | 'mild' | 'moderate' | 'severe';
```

- Pain: chip toggles presence; when present, a compact intensity control (default `moderate` if she only taps the chip). Stored as `{ id, intensity }`.
- Mood: multi-select chips; stored as `{ id }` without intensity.
- Note: textarea, autosave debounce 300ms.
- Tags: type to add (create `custom_tag` if new), chips of existing non-archived tags, no cap.
- Calendar: a small “has other data” mark when note, tags, or symptoms exist (independent of mucus/intercourse/flow).

- [ ] **Step 1: Implement catalog + UI + persist**
- [ ] **Step 2: Manual: mood+cramps+note+tag survive refresh; calendar other-data mark appears**
- [ ] **Step 3: Commit**

```bash
git add src/domain/catalog.ts src/ui/today src/ui/calendar/DayCell.tsx
git commit -m "feat: symptoms mood notes and custom tags"
```

---

### Task 20: Customize which symptom chips show

**Files:**
- Modify: `src/ui/settings/SettingsPage.tsx`, `src/ui/today/SymptomChips.tsx`

**Interfaces:**
- Settings list of pain + mood ids with show/hide toggles. Persist `meta.visibleSymptomIds`.
- `null` / missing = all visible.
- Hidden ids remain in historical `day_log` and exports; they just do not appear on Today.

- [ ] **Step 1: Implement**
- [ ] **Step 2: Hide “anxious”, confirm Today omits it; JSON backup still has old anxious days**
- [ ] **Step 3: Commit**

```bash
git add src/ui/settings/SettingsPage.tsx src/ui/today/SymptomChips.tsx
git commit -m "feat: customize visible symptom chips"
```

---

### Task 21: Fertile window on calendar (labeled estimate)

**Files:**
- Modify: `DayCell.tsx`, `CalendarPage.tsx`

**Interfaces:**
- For current (and optionally next) cycle, paint fertile range with a distinct pattern (dots or second outline), plus a legend: “Estimated fertile window”.
- Do not label a single day “ovulation” as a fact. Optional tiny “est.” on the ovulationEstimate day is OK if the legend still says estimate.
- Predicted period outline already exists; both can appear on the same month.

- [ ] **Step 1: Implement using `fertileWindow(cycleStart, cycleLengthUsed)`**
- [ ] **Step 2: Manual: 28-day onboard, fertile band appears ~offset 14; no copy claims certainty**
- [ ] **Step 3: Commit**

```bash
git add src/ui/calendar
git commit -m "feat: estimated fertile window on calendar"
```

---

### Task 22: Insights page

**Files:**
- Create: `src/domain/insights.ts`, `tests/domain/insights.test.ts`, `src/ui/insights/InsightsPage.tsx`

**Interfaces:**

```ts
export type CycleInsights = {
  averageCycleLength: number | null;
  averagePeriodLength: number | null;
  lastSixCycleLengths: number[];
  currentCycleDay: number | null;
  daysUntilPredictedPeriod: number | null; // negative if overdue
  symptomFrequencyByPhase: Array<{ phase: Phase; id: string; count: number }>;
  eggWhiteDaysThisCycle: IsoDate[];
  intercourseDaysThisCycle: IsoDate[];
  intercourseInEstimatedFertileWindow: boolean;
  intercourseOnEggWhiteDays: IsoDate[];
};

export function buildInsights(args: {
  today: IsoDate;
  cycles: Cycle[];
  averages: Averages;
  prediction: Prediction | null;
  days: DayLog[];
  currentCycleStart: IsoDate | null;
  currentCycleLength: number | null;
}): CycleInsights;
```

Symptom frequency: for each logged symptom on a day that falls in a known cycle, bucket by `phaseForDate`. Skip days that cannot be phased.

UI: numbers first; lists of egg-white and intercourse dates; a yes/no line “Intercourse overlapped the estimated fertile window this cycle” (wording must include **estimated**). DisclaimerBanner on this page.

- [ ] **Step 1: Failing tests** — fixture with intercourse on an egg-white day inside the window; assert flags true; averages match Task 5.
- [ ] **Step 2–4: Implement domain + page, tests pass**
- [ ] **Step 5: Commit**

```bash
git add src/domain/insights.ts tests/domain/insights.test.ts src/ui/insights
git commit -m "feat: basic insights averages mucus and intercourse"
```

---

### Task 23: CSV export

**Files:**
- Create: `src/export/csv.ts`, `tests/export/csv.test.ts`
- Modify: SettingsPage

**Interfaces:**

```ts
export function daysToCsv(days: DayLog[]): string;
```

Columns: `date,flow,mucus,intercourse,intercourse_protection,symptoms,tags,note`. RFC4180 quoting. Settings: “Download CSV”.

- [ ] **Step 1: Test quoting (comma in note, quotes in note)**
- [ ] **Step 2–4: Implement, wire button, pass**
- [ ] **Step 5: Commit**

```bash
git add src/export/csv.ts tests/export/csv.test.ts src/ui/settings/SettingsPage.tsx
git commit -m "feat: csv export of day logs"
```


---

### Task 24: Period reminder UX (in-app first, Notifications if allowed)

**Files:**
- Create: `src/ui/reminders/UpcomingBanner.tsx`
- Modify: SettingsPage, AppShell

**Interfaces:**
- If `daysUntilPredictedPeriod` is 0: banner “Period may start today (estimate).”
- If 1: “Period may start tomorrow (estimate).”
- Settings: “Period start reminder” toggle (default off until she opts in). When on, try `Notification.requestPermission()`; if denied or iOS PWA cannot show notifications, **keep the in-app banner** and show helper text: “On iPhone, Home Screen apps have limited notifications. This banner still appears in the app.”
- Daily “log if anything happened” toggle remains **off** by default; if on, in-app only for v1 (do not fight iOS push).

Do not implement a push server.

- [ ] **Step 1: Implement banner + settings copy**
- [ ] **Step 2: Manual: set typical cycle so prediction is tomorrow, confirm banner; toggle still works when Notification API is missing**
- [ ] **Step 3: Commit**

```bash
git add src/ui/reminders src/ui/AppShell.tsx src/ui/settings/SettingsPage.tsx
git commit -m "feat: estimated period reminder banner with iOS fallback copy"
```

---

### Task 24b: Sunday-first calendar (next)

Task 14 locked **Monday-first**. Change to **Sunday-first** (US / iPhone default). No Settings toggle — one week start only.

**Code today (all Monday-first):**
- `src/ui/calendar/monthGrid.ts`: `WEEKDAY_LABELS` Mon–Sun; `mondayFirstGrid`; `mondayOffset` = `(getUTCDay() + 6) % 7` (0 = Monday)
- `src/ui/calendar/MonthGrid.tsx`: `WEEKDAY_NAMES` Monday–Sunday (must stay aligned with labels)
- `src/ui/calendar/CalendarPage.tsx`: calls `mondayFirstGrid(month)`
- `tests/ui/monthGrid.test.ts`: asserts Mon-first labels and Jan 2026 pad from **2025-12-29**

**Files:**
- Modify: `src/ui/calendar/monthGrid.ts`, `MonthGrid.tsx`, `CalendarPage.tsx`
- Test: `tests/ui/monthGrid.test.ts`

**Interfaces:**
- Rename `mondayFirstGrid` → `monthGrid` (or `sundayFirstGrid`). Callers update.
- `WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']`
- Pad using UTC `getUTCDay()` as-is (0 = Sunday). Do not use local getters (DST).
- Still 42 cells. Domain cycle math unchanged.

- [ ] **Step 1: Write failing tests** (replace Monday-first cases)

```ts
it('uses Sunday-first weekday labels', () => {
  expect([...WEEKDAY_LABELS]).toEqual([
    'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat',
  ]);
});

it('pads January 2026 from Sunday 28 Dec 2025', () => {
  const cells = monthGrid({ year: 2026, month: 1 });
  expect(cells).toHaveLength(42);
  expect(cells[0]).toEqual({ date: '2025-12-28', inMonth: false });
  expect(cells[4]).toEqual({ date: '2026-01-01', inMonth: true }); // Thursday
  expect(cells.filter((c) => c.inMonth)).toHaveLength(31);
});

it('February 2026 starts on Sunday — no leading pad', () => {
  const cells = monthGrid({ year: 2026, month: 2 });
  expect(cells[0]).toEqual({ date: '2026-02-01', inMonth: true });
});
```

Keep the DST consecutive-dates test (Mar 7–9 2026).

- [ ] **Step 2: Run tests — expect FAIL**
- [ ] **Step 3: Implement Sunday-first grid + labels; update CalendarPage**
- [ ] **Step 4: Run tests — expect PASS**
- [ ] **Step 5: Commit**

```bash
git add src/ui/calendar/monthGrid.ts src/ui/calendar/MonthGrid.tsx src/ui/calendar/CalendarPage.tsx tests/ui/monthGrid.test.ts
git commit -m "feat: sunday-first calendar week"
```

---

### Task 24a: Extract application use-cases (after 24b, before 25)

**Why now, not earlier:** Today/Calendar/Insights/export/reminders exist, so the orchestration is visible. Pages currently call `useDb()` and `log*` helpers directly. Domain (`src/domain`) and `CycleRepo` stay as they are.


**Intent:**
- Add `src/app/` (or similar) with use-cases: log flow/mucus/intercourse/symptoms, get today view, get calendar marks, export backup, reminder state.
- Pages call use-cases, not `repo.upsertDay`.
- `DbProvider` remains: it only opens sql.js and injects the composition root.
- No schema change. No new product features in this task.

---

### Task 25: Settings completeness + about

**Files:**
- Modify: `src/ui/settings/SettingsPage.tsx`

Must include:
- Typical cycle / period length editors (update meta; predictions recompute)
- Units: “Metric (locked)”
- Customize categories (Task 20)
- JSON / CSV / PDF export
- Restore JSON
- Intercourse-in-PDF toggle
- Reminder toggles + iOS limitation note
- Install / Add to Home Screen help
- About + full disclaimer
- Short iOS backup hint: “Download JSON, then save to Files.”

- [ ] **Step 1: Fill remaining controls**
- [ ] **Step 2: Walk every Settings row on a 390-wide viewport**
- [ ] **Step 3: Commit**

```bash
git add src/ui/settings
git commit -m "feat: complete settings export reminders and disclaimer"
```

---

### Task 26: v1 verification

- [ ] **Step 1: Run `npm test` and `npm run build`**

Expected: all domain/storage/export tests PASS; production build succeeds.

- [ ] **Step 2: Device checklist (iPhone Safari)**

1. First visit: install help. Add to Home Screen.
2. Onboard last period + 28 / 5.
3. Log today: medium flow, egg-white mucus, intercourse none-protection, cramps moderate, mood irritable, a tag, a note.
4. Calendar: solid period, outline predicted, fertile estimate band, mucus + intercourse marks.
5. Insights: cycle day, days-until, egg-white list, intercourse-in-window line.
6. Airplane mode: app opens, yesterday log still there, JSON/CSV/PDF still download.
7. Restore JSON on a second browser profile (or after clearing site data) brings data back.

- [ ] **Step 3: Fix anything the checklist fails, then re-run tests**
- [ ] **Step 4: Commit if fixes landed**

```bash
git commit -m "fix: v1 device qa follow-ups"
```

---

# Out of scope (v1.1+ — do not implement in this plan)

- Exclude a cycle from averages
- Clue import
- PIN / WebAuthn
- Multi-day paint-to-log
- Mucus sensation chips
- BBT
- Partner sync / any server
- Pregnancy / perimenopause modes
- HealthKit, Watch, Oura

---

## Spec coverage checklist

| Spec section | Task(s) |
|--------------|---------|
| 3.1 Flow, period start/end, edit/delete | 3, 13, 14 (edit via Today; delete = Clear flow) |
| 3.2 Cycle model, last-6 averages | 4, 5 |
| 3.3 Predictions, onboarding defaults, no BC claims | 6, 12, 11 disclaimer |
| 3.3 Fertile window calendar estimate | 7, 21 |
| 3.4 Symptoms, notes, tags, customize | 19, 20 |
| 3.4.1 Mucus, not in algorithm, egg-white mark, insights count | 17, 22 |
| 3.4.2 Intercourse, null vs no, PDF opt-out | 18, 24 |
| 3.5 Today / Calendar / Insights / Settings | 13–14, 21–22, 26 |
| 3.6 Reminders + iOS fallback | 25 |
| 3.7 JSON/CSV/PDF | 15, 23, 24 |
| 3.8 Privacy, on-device, no analytics | 9–10, 16 |
| 4 PWA, 390×844, A2HS | 11, 16, 28 |
| 5.2 Domain tests | 2–8, 22 |
| 5.3 Schema | 9 |
| 6 v0 walking skeleton | Tasks 1–16 |
| 6 v1 daily usable | Tasks 17–28 |
| 8 Disclaimer copy | 11, 22, 24, 26 |

Multi-day paint-to-log is explicitly v1.1 if not cheap — **omitted**.

## Type names used throughout

`IsoDate`, `Flow`, `Period`, `Cycle`, `Averages`, `OnboardingDefaults`, `Prediction`, `FertileWindow`, `Phase`, `DayLog`, `Meta`, `CustomTag`, `CycleRepo`, `BackupFile`, `CycleInsights`. Later tasks must not rename these.
