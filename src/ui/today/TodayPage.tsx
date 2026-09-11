import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { addDays, todayLocal, diffDays } from '../../domain/dates';
import type { DayLog, Flow } from '../../domain/types';
import { useApp } from '../DbProvider';
import { FlowPicker } from './FlowPicker';
import {
  IntercourseFields,
  type IntercourseValue,
} from './IntercourseFields';
import { MucusPicker } from './MucusPicker';
import { selectedDateFromQuery } from './selectedDate';
import { SymptomChips } from './SymptomChips';
import { TagField } from './TagField';

const NOTE_DEBOUNCE_MS = 300;

export function TodayPage() {
  const app = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const [, setEpoch] = useState(0);
  const today = todayLocal();
  const selected = selectedDateFromQuery(searchParams.get('date'), today);
  const { day, cycleDay, visibleSymptomIds, tags } = app.getTodayView(selected);
  const [noteDraft, setNoteDraft] = useState(day?.note ?? '');

  useEffect(() => {
    setNoteDraft(day?.note ?? '');
  }, [selected, day?.note]);

  useEffect(() => {
    if (noteDraft === (day?.note ?? '')) return;
    const handle = window.setTimeout(() => {
      app.logNote(selected, noteDraft);
      setEpoch((n) => n + 1);
    }, NOTE_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [noteDraft, day?.note, app, selected]);

  function go(delta: number) {
    const next = addDays(selected, delta);
    if (next === today) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ date: next }, { replace: true });
    }
  }

  function IsFuture() {
    return diffDays(today, selected) > 0;
  }

  function onFlow(flow: Flow | null) {
    app.logFlow(selected, flow);
    setEpoch((n) => n + 1);
  }

  function onMucus(mucus: DayLog['mucus']) {
    app.logMucus(selected, mucus);
    setEpoch((n) => n + 1);
  }

  function onIntercourse(next: IntercourseValue) {
    app.logIntercourse(selected, next);
    setEpoch((n) => n + 1);
  }

  function onSymptoms(symptoms: DayLog['symptoms']) {
    app.logSymptoms(selected, symptoms);
    setEpoch((n) => n + 1);
  }

  function onTags(tags: string[]) {
    app.logTags(selected, tags);
    setEpoch((n) => n + 1);
  }

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <button
          type="button"
          aria-label="Previous day"
          className="h-tap w-tap min-h-tap min-w-tap flex-none rounded-lg border border-border bg-surface p-0 text-2xl leading-none text-ink"
          onClick={() => go(-1)}
        >
          ‹
        </button>
        <h1 className="m-0 flex-1 text-center">
          {selected === today ? 'Today' : selected}
        </h1>
        <button
          type="button"
          aria-label="Next day"
          className="h-tap w-tap min-h-tap min-w-tap flex-none rounded-lg border border-border bg-surface p-0 text-2xl leading-none text-ink"
          onClick={() => go(1)}
        >
          ›
        </button>
      </div>
      {cycleDay != null && cycleDay >= 1 ? (
        <p className="mb-5 text-center text-[0.9375rem] text-muted">
          Cycle day {cycleDay}
        </p>
      ) : null}
      <h2 className="mt-5 mb-2 text-sm font-semibold first-of-type:mt-0">Flow</h2>
      <FlowPicker value={day?.flow ?? null} disabled={IsFuture()} onChange={onFlow} />
      <h2 className="mt-5 mb-2 text-sm font-semibold">Cervical mucus</h2>
      <MucusPicker value={day?.mucus ?? null} disabled={IsFuture()} onChange={onMucus} />
      <h2 className="mt-5 mb-2 text-sm font-semibold">Intercourse</h2>
      <IntercourseFields
        value={{
          intercourse: day?.intercourse ?? null,
          intercourseProtection: day?.intercourseProtection ?? null,
        }}
        disabled={IsFuture()} 
        onChange={onIntercourse}
      />
      <h2 className="mt-5 mb-2 text-sm font-semibold">Symptoms</h2>
      <SymptomChips
        value={day?.symptoms ?? []}
        disabled={IsFuture()} 
        onChange={onSymptoms}
        visibleSymptomIds={visibleSymptomIds}
      />
      <h2 className="mt-5 mb-2 text-sm font-semibold">Tags</h2>
      <TagField
        selected={day?.tags ?? []}
        catalog={tags}
        onChange={onTags}
        onEnsureTag={(label) => app.ensureCustomTag(label)}
      />
      <h2 className="mt-5 mb-2 text-sm font-semibold">
        <label htmlFor="day-note">Note</label>
      </h2>
      <textarea
        id="day-note"
        className="block min-h-[5.5rem] w-full resize-y rounded-lg border border-border bg-surface px-3 py-2.5 leading-snug text-ink"
        value={noteDraft}
        onChange={(e) => setNoteDraft(e.target.value)}
        rows={3}
        placeholder="Optional note"
      />
    </div>
  );
}
