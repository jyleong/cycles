import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { addDays, todayLocal } from '../../domain/dates';
import type { DayLog, Flow } from '../../domain/types';
import { useDb } from '../DbProvider';
import { cycleDayNumber, lastPeriodStart } from './cycleDay';
import { FlowPicker } from './FlowPicker';
import {
  IntercourseFields,
  type IntercourseValue,
} from './IntercourseFields';
import { logFlow } from './logFlow';
import { logIntercourse } from './logIntercourse';
import { logMucus } from './logMucus';
import { logNote } from './logNote';
import { ensureCustomTag, logTags } from './logTags';
import { logSymptoms } from './logSymptoms';
import { MucusPicker } from './MucusPicker';
import { selectedDateFromQuery } from './selectedDate';
import { SymptomChips } from './SymptomChips';
import { TagField } from './TagField';

const NOTE_DEBOUNCE_MS = 300;

export function TodayPage() {
  const repo = useDb();
  const [searchParams, setSearchParams] = useSearchParams();
  const [, setEpoch] = useState(0);
  const today = todayLocal();
  const selected = selectedDateFromQuery(searchParams.get('date'), today);
  const day = repo.getDay(selected);
  const cycleDay = cycleDayNumber(
    lastPeriodStart(repo.listFlowByDate(), repo.getMeta().lastPeriodOnboarding),
    selected,
  );
  const [noteDraft, setNoteDraft] = useState(day?.note ?? '');

  useEffect(() => {
    setNoteDraft(day?.note ?? '');
  }, [selected, day?.note]);

  useEffect(() => {
    if (noteDraft === (day?.note ?? '')) return;
    const handle = window.setTimeout(() => {
      logNote(repo, selected, noteDraft);
      setEpoch((n) => n + 1);
    }, NOTE_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [noteDraft, day?.note, repo, selected]);

  function go(delta: number) {
    const next = addDays(selected, delta);
    if (next === today) {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ date: next }, { replace: true });
    }
  }

  function onFlow(flow: Flow | null) {
    logFlow(repo, selected, flow);
    setEpoch((n) => n + 1);
  }

  function onMucus(mucus: DayLog['mucus']) {
    logMucus(repo, selected, mucus);
    setEpoch((n) => n + 1);
  }

  function onIntercourse(next: IntercourseValue) {
    logIntercourse(repo, selected, next);
    setEpoch((n) => n + 1);
  }

  function onSymptoms(symptoms: DayLog['symptoms']) {
    logSymptoms(repo, selected, symptoms);
    setEpoch((n) => n + 1);
  }

  function onTags(tags: string[]) {
    logTags(repo, selected, tags);
    setEpoch((n) => n + 1);
  }

  return (
    <div className="today-page">
      <div className="date-nav">
        <button type="button" aria-label="Previous day" onClick={() => go(-1)}>
          ‹
        </button>
        <h1>{selected === today ? 'Today' : selected}</h1>
        <button type="button" aria-label="Next day" onClick={() => go(1)}>
          ›
        </button>
      </div>
      {cycleDay != null && cycleDay >= 1 ? (
        <p className="cycle-day">Cycle day {cycleDay}</p>
      ) : null}
      <h2 className="section-label">Flow</h2>
      <FlowPicker value={day?.flow ?? null} onChange={onFlow} />
      <h2 className="section-label">Cervical mucus</h2>
      <MucusPicker value={day?.mucus ?? null} onChange={onMucus} />
      <h2 className="section-label">Intercourse</h2>
      <IntercourseFields
        value={{
          intercourse: day?.intercourse ?? null,
          intercourseProtection: day?.intercourseProtection ?? null,
        }}
        onChange={onIntercourse}
      />
      <h2 className="section-label">Symptoms</h2>
      <SymptomChips
        value={day?.symptoms ?? []}
        onChange={onSymptoms}
        visibleSymptomIds={repo.getMeta().visibleSymptomIds}
      />
      <h2 className="section-label">Tags</h2>
      <TagField
        selected={day?.tags ?? []}
        catalog={repo.listTags()}
        onChange={onTags}
        onEnsureTag={(label) => ensureCustomTag(repo, label)}
      />
      <h2 className="section-label">
        <label htmlFor="day-note">Note</label>
      </h2>
      <textarea
        id="day-note"
        className="day-note"
        value={noteDraft}
        onChange={(e) => setNoteDraft(e.target.value)}
        rows={3}
        placeholder="Optional note"
      />
    </div>
  );
}
