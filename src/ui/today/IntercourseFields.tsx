import type { DayLog } from '../../domain/types';

const CHIP_ROW = 'flex flex-wrap gap-2';
const CHIP =
  'min-h-tap cursor-pointer rounded-full border border-border bg-surface px-3.5 font-semibold text-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white';
const SUBSECTION = 'mt-3 mb-1.5 text-[0.8125rem] font-semibold text-muted';

type Protection = NonNullable<DayLog['intercourseProtection']>;
type Count = 1 | 2;

const PROTECTION_CHIPS: Array<{ value: Protection; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'condom', label: 'Condom' },
  { value: 'other', label: 'Other' },
];

const COUNT_CHIPS: Array<{ value: Count; label: string }> = [
  { value: 1, label: '1' },
  { value: 2, label: '2+' },
];

export type IntercourseValue = {
  intercourse: DayLog['intercourse'];
  intercourseProtection: DayLog['intercourseProtection'];
};

export function IntercourseFields({
  value,
  disabled,
  onChange,
}: {
  value: IntercourseValue;
  disabled: boolean;
  onChange: (next: IntercourseValue) => void;
}) {
  const logged = value.intercourse != null;

  function toggle() {
    if (logged) {
      onChange({ intercourse: null, intercourseProtection: null });
    } else {
      onChange({ intercourse: 1, intercourseProtection: 'none' });
    }
  }

  return (
    <div>
      <div className={CHIP_ROW} role="group" aria-label="Intercourse">
        <button
          type="button"
          className={CHIP}
          aria-pressed={logged}
          aria-label={logged ? 'Intercourse yes' : 'Intercourse not logged'}
          data-intercourse={logged ? 'yes' : 'not-logged'}
          disabled={disabled}
          onClick={toggle}
        >
          Yes
        </button>
      </div>
      {logged ? (
        <>
          <h3 className={SUBSECTION}>Protection</h3>
          <div className={CHIP_ROW} role="group" aria-label="Protection">
            {PROTECTION_CHIPS.map((chip) => (
              <button
                key={chip.value}
                type="button"
                className={CHIP}
                aria-pressed={value.intercourseProtection === chip.value}
                data-protection={chip.value}
                disabled={disabled}
                onClick={() =>
                  onChange({
                    intercourse: value.intercourse,
                    intercourseProtection: chip.value,
                  })
                }
              >
                {chip.label}
              </button>
            ))}
          </div>
          <h3 className={SUBSECTION}>Count</h3>
          <div className={CHIP_ROW} role="group" aria-label="Intercourse count">
            {COUNT_CHIPS.map((chip) => (
              <button
                key={chip.value}
                type="button"
                className={CHIP}
                aria-pressed={value.intercourse === chip.value}
                data-count={chip.value}
                disabled={disabled}
                onClick={() =>
                  onChange({
                    intercourse: chip.value,
                    intercourseProtection: value.intercourseProtection,
                  })
                }
              >
                {chip.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}
