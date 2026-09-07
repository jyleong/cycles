import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { isValidIsoDate, parseIsoDate } from '../../domain/dates';
import { useDb } from '../DbProvider';
import { applyOnboarding } from './applyOnboarding';

export function OnboardingPage() {
  const repo = useDb();
  const meta = repo.getMeta();
  const navigate = useNavigate();
  const [lastPeriod, setLastPeriod] = useState('');
  const [cycleLength, setCycleLength] = useState(String(meta.typicalCycleLength));
  const [periodLength, setPeriodLength] = useState(String(meta.typicalPeriodLength));
  const [error, setError] = useState<string | null>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValidIsoDate(lastPeriod)) {
      setError('Enter the date your last period started.');
      return;
    }
    const typicalCycleLength = Number(cycleLength);
    const typicalPeriodLength = Number(periodLength);
    if (
      !Number.isInteger(typicalCycleLength) ||
      typicalCycleLength < 15 ||
      typicalCycleLength > 60
    ) {
      setError('Typical cycle length must be 15–60 days.');
      return;
    }
    if (
      !Number.isInteger(typicalPeriodLength) ||
      typicalPeriodLength < 1 ||
      typicalPeriodLength > 15
    ) {
      setError('Typical period length must be 1–15 days.');
      return;
    }
    applyOnboarding(repo, {
      lastPeriodOnboarding: parseIsoDate(lastPeriod),
      typicalCycleLength,
      typicalPeriodLength,
    });
    navigate('/today', { replace: true });
  }

  return (
    <main className="page">
      <h1>Welcome</h1>
      <p className="lede">
        Enter when your last period started and your usual lengths. You can change these later.
      </p>
      <form className="stack-form" onSubmit={onSubmit}>
        <label htmlFor="last-period-start">Last period start</label>
        <input
          id="last-period-start"
          name="lastPeriodStart"
          type="date"
          required
          value={lastPeriod}
          onChange={(event) => setLastPeriod(event.target.value)}
        />

        <label htmlFor="typical-cycle-length">Typical cycle length (days)</label>
        <input
          id="typical-cycle-length"
          name="typicalCycleLength"
          type="number"
          required
          min={15}
          max={60}
          step={1}
          value={cycleLength}
          onChange={(event) => setCycleLength(event.target.value)}
        />

        <label htmlFor="typical-period-length">Typical period length (days)</label>
        <input
          id="typical-period-length"
          name="typicalPeriodLength"
          type="number"
          required
          min={1}
          max={15}
          step={1}
          value={periodLength}
          onChange={(event) => setPeriodLength(event.target.value)}
        />

        {error ? <p role="alert">{error}</p> : null}

        <button type="submit">Continue</button>
      </form>
    </main>
  );
}
