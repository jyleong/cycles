import {
  INTENSITY_OPTIONS,
  MOOD_IDS,
  MOOD_LABELS,
  PAIN_IDS,
  PAIN_LABELS,
  type Intensity,
  type MoodId,
  type PainId,
} from '../../domain/catalog';
import type { DayLog } from '../../domain/types';
import { isSymptomVisible } from './isSymptomVisible';

type SymptomEntry = DayLog['symptoms'][number];

const CHIP_ROW = 'flex flex-wrap gap-2';
const CHIP =
  'min-h-tap cursor-pointer rounded-full border border-border bg-surface px-3.5 font-semibold text-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white';
const CHIP_COMPACT = `${CHIP} px-2.5 text-[0.8125rem]`;
const SUBSECTION = 'mt-3 mb-1.5 text-[0.8125rem] font-semibold text-muted';

const DEFAULT_PAIN_INTENSITY: Intensity = 'moderate';

function entryFor(symptoms: DayLog['symptoms'], id: string): SymptomEntry | undefined {
  return symptoms.find((s) => s.id === id);
}

function upsertPain(
  symptoms: DayLog['symptoms'],
  id: PainId,
  intensity: Intensity | null,
): DayLog['symptoms'] {
  const without = symptoms.filter((s) => s.id !== id);
  if (intensity == null) return without;
  return [...without, { id, intensity }];
}

function toggleMood(
  symptoms: DayLog['symptoms'],
  id: MoodId,
): DayLog['symptoms'] {
  if (entryFor(symptoms, id) != null) {
    return symptoms.filter((s) => s.id !== id);
  }
  return [...symptoms, { id }];
}

export function SymptomChips({
  value,
  disabled,
  onChange,
  visibleSymptomIds = null,
}: {
  value: DayLog['symptoms'];
  disabled: boolean,
  onChange: (next: DayLog['symptoms']) => void;
  /** null / missing = all catalog chips visible. */
  visibleSymptomIds?: string[] | null;
}) {
  const painIds = PAIN_IDS.filter((id) =>
    isSymptomVisible(id, visibleSymptomIds),
  );
  const moodIds = MOOD_IDS.filter((id) =>
    isSymptomVisible(id, visibleSymptomIds),
  );
  return (
    <div>
      {painIds.length > 0 ? (
        <>
          <h3 className={SUBSECTION}>Pain</h3>
          <div className={CHIP_ROW} role="group" aria-label="Pain">
            {painIds.map((id) => {
              const entry = entryFor(value, id);
              const pressed = entry != null;
              return (
                <button
                  key={id}
                  type="button"
                  className={CHIP}
                  aria-pressed={pressed}
                  data-pain={id}
                  disabled={disabled}
                  onClick={() =>
                    onChange(
                      upsertPain(
                        value,
                        id,
                        pressed ? null : DEFAULT_PAIN_INTENSITY,
                      ),
                    )
                  }
                >
                  {PAIN_LABELS[id]}
                </button>
              );
            })}
          </div>
          {painIds.map((id) => {
            const entry = entryFor(value, id);
            if (entry == null) return null;
            const intensity = entry.intensity ?? DEFAULT_PAIN_INTENSITY;
            return (
              <div key={`${id}-intensity`} className="mt-2">
                <span
                  className="mb-1 block text-xs text-muted"
                  id={`intensity-${id}-label`}
                >
                  {PAIN_LABELS[id]} intensity
                </span>
                <div
                  className={CHIP_ROW}
                  role="group"
                  aria-labelledby={`intensity-${id}-label`}
                >
                  {INTENSITY_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      className={CHIP_COMPACT}
                      aria-pressed={intensity === opt}
                      data-pain-intensity={id}
                      data-intensity={opt}
                      disabled={disabled}
                      onClick={() => onChange(upsertPain(value, id, opt))}
                    >
                      {opt.charAt(0).toUpperCase() + opt.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      ) : null}
      {moodIds.length > 0 ? (
        <>
          <h3 className={SUBSECTION}>Mood</h3>
          <div className={CHIP_ROW} role="group" aria-label="Mood">
            {moodIds.map((id) => {
              const pressed = entryFor(value, id) != null;
              return (
                <button
                  key={id}
                  type="button"
                  className={CHIP}
                  aria-pressed={pressed}
                  data-mood={id}
                  onClick={() => onChange(toggleMood(value, id))}
                >
                  {MOOD_LABELS[id]}
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
