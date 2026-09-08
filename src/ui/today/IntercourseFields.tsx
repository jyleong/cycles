import type { DayLog } from '../../domain/types';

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
  onChange,
}: {
  value: IntercourseValue;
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
    <div className="intercourse-fields">
      <div className="chip-row" role="group" aria-label="Intercourse">
        <button
          type="button"
          className="chip"
          aria-pressed={logged}
          aria-label={logged ? 'Intercourse yes' : 'Intercourse not logged'}
          data-intercourse={logged ? 'yes' : 'not-logged'}
          onClick={toggle}
        >
          Yes
        </button>
      </div>
      {logged ? (
        <>
          <h3 className="subsection-label">Protection</h3>
          <div className="chip-row" role="group" aria-label="Protection">
            {PROTECTION_CHIPS.map((chip) => (
              <button
                key={chip.value}
                type="button"
                className="chip"
                aria-pressed={value.intercourseProtection === chip.value}
                data-protection={chip.value}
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
          <h3 className="subsection-label">Count</h3>
          <div className="chip-row" role="group" aria-label="Intercourse count">
            {COUNT_CHIPS.map((chip) => (
              <button
                key={chip.value}
                type="button"
                className="chip"
                aria-pressed={value.intercourse === chip.value}
                data-count={chip.value}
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
