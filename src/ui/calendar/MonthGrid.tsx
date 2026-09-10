import type { Flow, IsoDate } from '../../domain/types';
import type { CalendarMarks, LoggedMucus } from './calendarModel';
import { dayVisual } from './calendarModel';
import { DayCell } from './DayCell';
import { WEEKDAY_LABELS, type MonthCell } from './monthGrid';

const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export function MonthGrid({
  cells,
  today,
  flowByDate,
  mucusByDate,
  intercourseDates,
  otherDataDates,
  marks,
  labelledBy,
}: {
  cells: MonthCell[];
  today: IsoDate;
  flowByDate: ReadonlyMap<IsoDate, Flow>;
  mucusByDate: ReadonlyMap<IsoDate, LoggedMucus>;
  intercourseDates: ReadonlySet<IsoDate>;
  otherDataDates: ReadonlySet<IsoDate>;
  marks: CalendarMarks;
  labelledBy: string;
}) {
  return (
    <div className="month-grid" role="region" aria-labelledby={labelledBy}>
      <div className="month-grid__weekdays">
        {WEEKDAY_LABELS.map((label, i) => (
          <div
            key={label}
            className="month-grid__weekday"
            title={WEEKDAY_NAMES[i] ?? label}
          >
            {label}
          </div>
        ))}
      </div>
      <div className="month-grid__days">
        {cells.map((cell) => {
          const visual = dayVisual(
            cell.date,
            flowByDate,
            marks,
            mucusByDate,
            intercourseDates,
            otherDataDates,
          );
          return (
            <DayCell
              key={cell.date}
              date={cell.date}
              inMonth={cell.inMonth}
              isToday={cell.date === today}
              loggedPeriod={visual.loggedPeriod}
              spotting={visual.spotting}
              predicted={visual.predicted}
              fertile={visual.fertile}
              ovulationEstimate={visual.ovulationEstimate}
              cycleDay={visual.cycleDay}
              mucusMark={visual.mucusMark}
              intercourse={visual.intercourse}
              otherData={visual.otherData}
            />
          );
        })}
      </div>
    </div>
  );
}
