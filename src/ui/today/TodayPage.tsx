import { useState } from 'react';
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
import { MucusPicker } from './MucusPicker';
import { selectedDateFromQuery } from './selectedDate';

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
    </div>
  );
}
