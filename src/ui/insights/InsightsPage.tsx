import {
  averages,
  buildCycles,
  buildInsights,
  inferPeriods,
  predict,
  todayLocal,
} from '../../domain';
import { DisclaimerBanner } from '../DisclaimerBanner';
import { useDb } from '../DbProvider';
import { lastPeriodStart } from '../today/cycleDay';

function formatAverage(n: number | null): string {
  if (n == null) return '—';
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export function InsightsPage() {
  const repo = useDb();
  const today = todayLocal();
  const meta = repo.getMeta();
  const flowByDate = repo.listFlowByDate();
  const cycles = buildCycles(inferPeriods(flowByDate));
  const avg = averages(cycles);
  const currentCycleStart = lastPeriodStart(flowByDate, meta.lastPeriodOnboarding);
  const prediction =
    currentCycleStart == null
      ? null
      : predict({
          lastPeriodStart: currentCycleStart,
          averages: avg,
          defaults: {
            typicalCycleLength: meta.typicalCycleLength,
            typicalPeriodLength: meta.typicalPeriodLength,
          },
        });
  const currentCycleLength = prediction?.cycleLengthUsed ?? null;
  const days = repo.exportAll().days;
  const insights = buildInsights({
    today,
    cycles,
    averages: avg,
    prediction,
    days,
    currentCycleStart,
    currentCycleLength,
  });

  const fertileOverlapLabel = insights.intercourseInEstimatedFertileWindow
    ? 'Yes'
    : 'No';

  return (
    <div className="insights-page">
      <h1>Insights</h1>
      <DisclaimerBanner />

      <section aria-labelledby="insights-numbers-heading">
        <h2 id="insights-numbers-heading">Averages</h2>
        <dl className="insights-stats">
          <div>
            <dt>Average cycle length</dt>
            <dd>{formatAverage(insights.averageCycleLength)} days</dd>
          </div>
          <div>
            <dt>Average period length</dt>
            <dd>{formatAverage(insights.averagePeriodLength)} days</dd>
          </div>
          <div>
            <dt>Current cycle day</dt>
            <dd>{insights.currentCycleDay ?? '—'}</dd>
          </div>
          <div>
            <dt>Days until predicted period</dt>
            <dd>
              {insights.daysUntilPredictedPeriod == null
                ? '—'
                : insights.daysUntilPredictedPeriod}
            </dd>
          </div>
        </dl>

        <h3>Last 6 cycle lengths</h3>
        {insights.lastSixCycleLengths.length === 0 ? (
          <p className="insights-empty">No complete cycles yet.</p>
        ) : (
          <ol className="insights-cycle-lengths">
            {insights.lastSixCycleLengths.map((len, i) => (
              <li key={`${len}-${i}`}>{len} days</li>
            ))}
          </ol>
        )}

        {insights.symptomFrequencyByPhase.length > 0 ? (
          <>
            <h3>Symptom frequency by phase</h3>
            <ul className="insights-symptoms">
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
        <h2 id="insights-mucus-heading">This cycle</h2>
        <p>
          Intercourse overlapped the estimated fertile window this cycle:{' '}
          <strong>{fertileOverlapLabel}</strong>
        </p>

        <h3>Egg-white mucus days</h3>
        {insights.eggWhiteDaysThisCycle.length === 0 ? (
          <p className="insights-empty">None logged.</p>
        ) : (
          <ul>
            {insights.eggWhiteDaysThisCycle.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}

        <h3>Intercourse days</h3>
        {insights.intercourseDaysThisCycle.length === 0 ? (
          <p className="insights-empty">None logged.</p>
        ) : (
          <ul>
            {insights.intercourseDaysThisCycle.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        )}

        {insights.intercourseOnEggWhiteDays.length > 0 ? (
          <>
            <h3>Intercourse on egg-white days</h3>
            <ul>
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
