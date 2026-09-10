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
      {view.cycleDayToday != null && view.cycleDayToday >= 1 ? (
        <p className="cycle-day">Cycle day {view.cycleDayToday}</p>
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
