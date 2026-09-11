import { useState } from 'react';
import { todayLocal } from '../../domain/dates';
import { useApp } from '../DbProvider';
import { MonthGrid } from './MonthGrid';
import {
  addCalendarMonths,
  formatMonthTitle,
  yearMonthFromDate,
} from './monthGrid';

export function CalendarPage() {
  const app = useApp();
  const [month, setMonth] = useState(() => yearMonthFromDate(todayLocal()));
  const view = app.getCalendarView(month);

  return (
    <div>
      <div className="mb-2 flex items-center gap-2">
        <button
          type="button"
          aria-label="Previous month"
          className="h-tap w-tap min-h-tap min-w-tap flex-none rounded-lg border border-border bg-surface p-0 text-2xl leading-none text-ink"
          onClick={() => setMonth(addCalendarMonths(month, -1))}
        >
          ‹
        </button>
        <h1 id="calendar-month-title" className="m-0 flex-1 text-center">
          {formatMonthTitle(month)}
        </h1>
        <button
          type="button"
          aria-label="Next month"
          className="h-tap w-tap min-h-tap min-w-tap flex-none rounded-lg border border-border bg-surface p-0 text-2xl leading-none text-ink"
          onClick={() => setMonth(addCalendarMonths(month, 1))}
        >
          ›
        </button>
      </div>
      {view.cycleDayToday != null && view.cycleDayToday >= 1 ? (
        <p className="mb-5 text-center text-[0.9375rem] text-muted">
          Cycle day {view.cycleDayToday}
        </p>
      ) : null}
      <MonthGrid
        cells={view.cells}
        today={view.today}
        flowByDate={view.flowByDate}
        mucusByDate={view.mucusByDate}
        intercourseDates={view.intercourseDates}
        otherDataDates={view.otherDataDates}
        marks={view.marks}
        labelledBy="calendar-month-title"
      />
      <ul
        className="mt-4 flex list-none flex-wrap gap-x-4 gap-y-3 p-0 text-[0.8125rem] text-muted"
        aria-label="Calendar legend"
      >
        <li className="flex items-center gap-1.5">
          <span className="legend-swatch legend-swatch--period" aria-hidden="true" />
          Logged period
        </li>
        <li className="flex items-center gap-1.5">
          <span className="legend-swatch legend-swatch--spot" aria-hidden="true" />
          Spotting
        </li>
        <li className="flex items-center gap-1.5">
          <span className="legend-swatch legend-swatch--predicted" aria-hidden="true" />
          Predicted period
        </li>
        <li className="flex items-center gap-1.5">
          <span className="legend-swatch legend-swatch--fertile" aria-hidden="true" />
          Estimated fertile window
        </li>
        <li className="flex items-center gap-1.5">
          <span className="legend-swatch legend-swatch--mucus" aria-hidden="true" />
          <span className="legend-swatch legend-swatch--mucus-strong" aria-hidden="true" />
          Mucus (stronger = egg-white)
        </li>
        <li className="flex items-center gap-1.5">
          <span className="legend-swatch legend-swatch--intercourse" aria-hidden="true" />
          Intercourse
        </li>
        <li className="flex items-center gap-1.5">
          <span className="legend-swatch legend-swatch--other-data" aria-hidden="true" />
          Symptoms, note, or tags
        </li>
      </ul>
    </div>
  );
}
