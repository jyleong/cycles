import { useState } from 'react';
import { todayLocal } from '../../domain/dates';
import { useDb } from '../DbProvider';
import { cycleDayNumber } from '../today/cycleDay';
import {
  calendarMarks,
  intercourseDatesFromDays,
  mucusByDateFromDays,
  otherDataDatesFromDays,
} from './calendarModel';
import { MonthGrid } from './MonthGrid';
import {
  addCalendarMonths,
  formatMonthTitle,
  mondayFirstGrid,
  yearMonthFromDate,
} from './monthGrid';

export function CalendarPage() {
  const repo = useDb();
  const today = todayLocal();
  const [month, setMonth] = useState(() => yearMonthFromDate(today));
  const meta = repo.getMeta();
  const flowByDate = repo.listFlowByDate();
  const cells = mondayFirstGrid(month);
  const first = cells[0];
  const last = cells[cells.length - 1];
  const daysInView =
    first != null && last != null ? repo.listDays(first.date, last.date) : [];
  const mucusByDate = mucusByDateFromDays(daysInView);
  const intercourseDates = intercourseDatesFromDays(daysInView);
  const otherDataDates = otherDataDatesFromDays(daysInView);
  const marks = calendarMarks({
    flowByDate,
    lastPeriodOnboarding: meta.lastPeriodOnboarding,
    typicalCycleLength: meta.typicalCycleLength,
    typicalPeriodLength: meta.typicalPeriodLength,
  });
  const cycleDayToday = cycleDayNumber(marks.lastPeriodStart, today);

  return (
    <div className="calendar-page">
      <div className="date-nav">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setMonth(addCalendarMonths(month, -1))}
        >
          ‹
        </button>
        <h1 id="calendar-month-title">{formatMonthTitle(month)}</h1>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setMonth(addCalendarMonths(month, 1))}
        >
          ›
        </button>
      </div>
      {cycleDayToday != null && cycleDayToday >= 1 ? (
        <p className="cycle-day">Cycle day {cycleDayToday}</p>
      ) : null}
      <MonthGrid
        cells={cells}
        today={today}
        flowByDate={flowByDate}
        mucusByDate={mucusByDate}
        intercourseDates={intercourseDates}
        otherDataDates={otherDataDates}
        marks={marks}
        labelledBy="calendar-month-title"
      />
      <ul className="calendar-legend" aria-label="Calendar legend">
        <li>
          <span className="legend-swatch legend-swatch--period" aria-hidden="true" />
          Logged period
        </li>
        <li>
          <span className="legend-swatch legend-swatch--spot" aria-hidden="true" />
          Spotting
        </li>
        <li>
          <span className="legend-swatch legend-swatch--predicted" aria-hidden="true" />
          Predicted period
        </li>
        <li>
          <span className="legend-swatch legend-swatch--fertile" aria-hidden="true" />
          Estimated fertile window
        </li>
        <li>
          <span className="legend-swatch legend-swatch--mucus" aria-hidden="true" />
          <span className="legend-swatch legend-swatch--mucus-strong" aria-hidden="true" />
          Mucus (stronger = egg-white)
        </li>
        <li>
          <span className="legend-swatch legend-swatch--intercourse" aria-hidden="true" />
          Intercourse
        </li>
        <li>
          <span className="legend-swatch legend-swatch--other-data" aria-hidden="true" />
          Symptoms, note, or tags
        </li>
      </ul>
    </div>
  );
}
