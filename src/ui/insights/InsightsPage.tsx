import { DisclaimerBanner } from '../DisclaimerBanner';
import { useApp } from '../DbProvider';

function formatAverage(n: number | null): string {
  if (n == null) return '—';
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

const H2 = 'mb-2 text-lg font-semibold';
const H3 = 'mt-3 mb-1.5 text-sm font-semibold';
const EMPTY = 'text-sm text-muted';
const LIST = 'm-0 list-disc pl-5';

export function InsightsPage() {
  const insights = useApp().getInsights();

  const fertileOverlapLabel = insights.intercourseInEstimatedFertileWindow
    ? 'Yes'
    : 'No';

  return (
    <div className="flex max-w-md flex-col gap-4">
      <h1>Insights</h1>
      <DisclaimerBanner />

      <section aria-labelledby="insights-numbers-heading">
        <h2 id="insights-numbers-heading" className={H2}>
          Averages
        </h2>
        <dl className="m-0 flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="m-0 text-sm text-muted">Average cycle length</dt>
            <dd className="m-0 font-semibold">
              {formatAverage(insights.averageCycleLength)} days
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="m-0 text-sm text-muted">Average period length</dt>
            <dd className="m-0 font-semibold">
              {formatAverage(insights.averagePeriodLength)} days
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="m-0 text-sm text-muted">Current cycle day</dt>
            <dd className="m-0 font-semibold">{insights.currentCycleDay ?? '—'}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="m-0 text-sm text-muted">Days until predicted period</dt>
            <dd className="m-0 font-semibold">
              {insights.daysUntilPredictedPeriod == null
                ? '—'
                : insights.daysUntilPredictedPeriod}
            </dd>
          </div>
        </dl>

        <h3 className={H3}>Last 6 cycle lengths</h3>
        {insights.lastSixCycleLengths.length === 0 ? (
          <p className={EMPTY}>No complete cycles yet.</p>
        ) : (
          <ol className={LIST}>
            {insights.lastSixCycleLengths.map((len, i) => (
              <li key={`${len}-${i}`}>{len} days</li>
            ))}
          </ol>
        )}

        {insights.symptomFrequencyByPhase.length > 0 ? (
          <>
            <h3 className={H3}>Symptom frequency by phase</h3>
            <ul className={LIST}>
              {insights.symptomFrequencyByPhase.map((row) => (
                <li key={`${row.phase}-${row.id}`}>
                  {row.phase}: {row.id} × {row.count}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <section aria-labelledby="insights-mucus-heading">
        <h2 id="insights-mucus-heading" className={H2}>
          This cycle
        </h2>
        <p className="m-0">
          Intercourse overlapped the estimated fertile window this cycle:{' '}
          <strong>{fertileOverlapLabel}</strong>
        </p>

        <h3 className={H3}>Egg-white mucus days</h3>
        {insights.eggWhiteDaysThisCycle.length === 0 ? (
          <p className={EMPTY}>None logged.</p>
        ) : (
          <ul className={LIST}>
            {insights.eggWhiteDaysThisCycle.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}

        <h3 className={H3}>Intercourse days</h3>
        {insights.intercourseDaysThisCycle.length === 0 ? (
          <p className={EMPTY}>None logged.</p>
        ) : (
          <ul className={LIST}>
            {insights.intercourseDaysThisCycle.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}

        {insights.intercourseOnEggWhiteDays.length > 0 ? (
          <>
            <h3 className={H3}>Intercourse on egg-white days</h3>
            <ul className={LIST}>
              {insights.intercourseOnEggWhiteDays.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    </div>
  );
}
