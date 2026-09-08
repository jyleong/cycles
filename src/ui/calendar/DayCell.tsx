import { Link } from 'react-router';
import type { IsoDate } from '../../domain/types';
import { dayAriaLabel } from './calendarModel';

export function DayCell({
  date,
  inMonth,
  isToday,
  loggedPeriod,
  spotting,
  predicted,
  cycleDay,
}: {
  date: IsoDate;
  inMonth: boolean;
  isToday: boolean;
  loggedPeriod: boolean;
  spotting: boolean;
  predicted: boolean;
  cycleDay: number | null;
}) {
  const classes = ['day-cell'];
  if (!inMonth) classes.push('day-cell--outside');
  if (isToday) classes.push('day-cell--today');
  if (loggedPeriod) classes.push('day-cell--period');
  if (predicted) classes.push('day-cell--predicted');
  if (spotting && !loggedPeriod) classes.push('day-cell--spotting');

  return (
    <Link
      to={`/today?date=${date}`}
      className={classes.join(' ')}
      aria-label={dayAriaLabel({
        date,
        loggedPeriod,
        spotting,
        predicted,
        cycleDay,
        isToday,
      })}
      {...(isToday ? { 'aria-current': 'date' as const } : {})}
      data-date={date}
      data-period={loggedPeriod ? 'logged' : predicted ? 'predicted' : undefined}
      data-spotting={spotting ? 'true' : undefined}
      data-cycle-day={cycleDay ?? undefined}
    >
      <span className="day-cell__date">{Number(date.slice(8, 10))}</span>
      {spotting && !loggedPeriod ? (
        <span className="day-cell__spot" aria-hidden="true" />
      ) : null}
      {predicted ? (
        <span className="day-cell__predicted-label" aria-hidden="true">
          predicted
        </span>
      ) : null}
    </Link>
  );
}
