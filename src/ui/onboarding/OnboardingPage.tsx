import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { isValidIsoDate, parseIsoDate } from '../../domain/dates';
import { useApp } from '../DbProvider';

export function OnboardingPage() {
  const app = useApp();
  const defaults = app.getOnboardingDefaults();
  const navigate = useNavigate();
  const [lastPeriod, setLastPeriod] = useState('');
  const [cycleLength, setCycleLength] = useState(String(defaults.typicalCycleLength));
  const [periodLength, setPeriodLength] = useState(String(defaults.typicalPeriodLength));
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
    app.applyOnboarding({
      lastPeriodOnboarding: parseIsoDate(lastPeriod),
      typicalCycleLength,
      typicalPeriodLength,
    });
    navigate('/app/today', { replace: true });
  }

  return (
    <main className="min-h-dvh pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))]">
      <h1>Welcome</h1>
      <p className="mb-6 max-w-md text-muted">
        Enter when your last period started and your usual lengths. You can change these later.
      </p>
      <form className="flex max-w-md flex-col gap-2" onSubmit={onSubmit}>
        <label className="mt-2 text-sm font-semibold" htmlFor="last-period-start">
          Last period start
        </label>
        <input
          id="last-period-start"
          name="lastPeriodStart"
          type="date"
          required
          className="min-h-tap w-full rounded-lg border border-border bg-surface px-3 text-ink"
          value={lastPeriod}
          onChange={(event) => setLastPeriod(event.target.value)}
        />

        <label className="mt-2 text-sm font-semibold" htmlFor="typical-cycle-length">
          Typical cycle length (days)
        </label>
        <input
          id="typical-cycle-length"
          name="typicalCycleLength"
          type="number"
          required
          min={15}
          max={60}
          step={1}
          className="min-h-tap w-full rounded-lg border border-border bg-surface px-3 text-ink"
          value={cycleLength}
          onChange={(event) => setCycleLength(event.target.value)}
        />

        <label className="mt-2 text-sm font-semibold" htmlFor="typical-period-length">
          Typical period length (days)
        </label>
        <input
          id="typical-period-length"
          name="typicalPeriodLength"
          type="number"
          required
          min={1}
          max={15}
          step={1}
          className="min-h-tap w-full rounded-lg border border-border bg-surface px-3 text-ink"
          value={periodLength}
          onChange={(event) => setPeriodLength(event.target.value)}
        />

        {error ? <p className="mt-2 text-[#8a2b2b]" role="alert">{error}</p> : null}

        <button
          type="submit"
          className="mt-4 min-h-tap rounded-lg bg-accent px-4 font-semibold text-white"
        >
          Continue
        </button>
      </form>
    </main>
  );
}
