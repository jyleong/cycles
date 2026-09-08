import type { Flow, IsoDate } from '../../domain/types';
import type { CalendarMarks } from './calendarModel';
import { dayVisual } from './calendarModel';
import { DayCell } from './DayCell';
import { WEEKDAY_LABELS, type MonthCell } from './monthGrid';

const WEEKDAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export function MonthGrid({
  cells,
  today,
  flowByDate,
  marks,
  labelledBy,
}: {
  cells: MonthCell[];
  today: IsoDate;
  flowByDate: ReadonlyMap<IsoDate, Flow>;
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
          const visual = dayVisual(cell.date, flowByDate, marks);
          return (
            <DayCell
              key={cell.date}
              date={cell.date}
              inMonth={cell.inMonth}
              isToday={cell.date === today}
              loggedPeriod={visual.loggedPeriod}
              spotting={visual.spotting}
              predicted={visual.predicted}
              cycleDay={visual.cycleDay}
            />
          );
        })}
      </div>
    </div>
  );
}
