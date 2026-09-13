import { Link } from 'react-router';
import type { IsoDate } from '../../domain/types';
import { dayAriaLabel, type MucusMark } from './calendarModel';

export function DayCell({
  date,
  inMonth,
  isToday,
  loggedPeriod,
  spotting,
  predicted,
  fertile,
  ovulationEstimate,
  cycleDay,
  mucusMark,
  intercourse,
  otherData,
}: {
  date: IsoDate;
  inMonth: boolean;
  isToday: boolean;
  loggedPeriod: boolean;
  spotting: boolean;
  predicted: boolean;
  fertile: boolean;
  ovulationEstimate: boolean;
  cycleDay: number | null;
  mucusMark: MucusMark | null;
  intercourse: boolean;
  otherData: boolean;
}) {
  const classes = ['day-cell'];
  if (!inMonth) classes.push('day-cell--outside');
  if (isToday) classes.push('day-cell--today');
  if (loggedPeriod) classes.push('day-cell--period');
  if (predicted) classes.push('day-cell--predicted');
  if (fertile) classes.push('day-cell--fertile');
  if (spotting && !loggedPeriod) classes.push('day-cell--spotting');
  if (mucusMark === 'weak') classes.push('day-cell--mucus');
  if (mucusMark === 'strong') classes.push('day-cell--mucus-strong');
  if (intercourse) classes.push('day-cell--intercourse');
  if (otherData) classes.push('day-cell--other-data');

  return (
    <Link
      to={`/app/today?date=${date}`}
      className={classes.join(' ')}
      aria-label={dayAriaLabel({
        date,
        loggedPeriod,
        spotting,
        predicted,
        fertile,
        ovulationEstimate,
        cycleDay,
        isToday,
        mucusMark,
        intercourse,
        otherData,
      })}
      {...(isToday ? { 'aria-current': 'date' as const } : {})}
      data-date={date}
      data-period={loggedPeriod ? 'logged' : predicted ? 'predicted' : undefined}
      data-spotting={spotting ? 'true' : undefined}
      data-fertile={fertile ? 'true' : undefined}
      data-ovulation-estimate={ovulationEstimate ? 'true' : undefined}
      data-cycle-day={cycleDay ?? undefined}
      data-mucus={mucusMark ?? undefined}
      data-intercourse={intercourse ? 'true' : undefined}
      data-other-data={otherData ? 'true' : undefined}
    >
      <span className="day-cell__date">{Number(date.slice(8, 10))}</span>
      {spotting && !loggedPeriod ? (
        <span className="day-cell__spot" aria-hidden="true" />
      ) : null}
      {mucusMark != null ? (
        <span
          className={
            mucusMark === 'strong'
              ? 'day-cell__mucus day-cell__mucus--strong'
              : 'day-cell__mucus'
          }
          aria-hidden="true"
        />
      ) : null}
      {intercourse ? (
        <span className="day-cell__intercourse" aria-hidden="true" />
      ) : null}
      {otherData ? (
        <span className="day-cell__other-data" aria-hidden="true" />
      ) : null}
      {predicted ? (
        <span className="day-cell__predicted-label" aria-hidden="true">
          predicted
        </span>
      ) : null}
      {ovulationEstimate ? (
        <span className="day-cell__est-label" aria-hidden="true">
          est.
        </span>
      ) : null}
    </Link>
  );
}
