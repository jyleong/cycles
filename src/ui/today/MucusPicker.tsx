import type { DayLog } from '../../domain/types';

type MucusValue = NonNullable<DayLog['mucus']>;

const MUCUS_CHIPS: Array<{ value: MucusValue; label: string }> = [
  { value: 'none', label: 'None/dry' },
  { value: 'sticky', label: 'Sticky' },
  { value: 'creamy', label: 'Creamy' },
  { value: 'watery', label: 'Watery' },
  { value: 'egg_white', label: 'Egg-white' },
];

export function MucusPicker({
  value,
  onChange,
}: {
  value: DayLog['mucus'];
  onChange: (mucus: DayLog['mucus']) => void;
}) {
  return (
    <div className="mucus-picker">
      <div className="chip-row" role="group" aria-label="Cervical mucus">
        {MUCUS_CHIPS.map((chip) => (
          <button
            key={chip.value}
            type="button"
            className="chip"
            aria-pressed={value === chip.value}
            data-mucus={chip.value}
            onClick={() => onChange(chip.value)}
          >
            {chip.label}
          </button>
        ))}
        <button
          type="button"
          className="chip"
          data-mucus="clear"
          onClick={() => onChange(null)}
        >
          Clear
        </button>
      </div>
      <p className="field-hint">
        Egg-white / stretchy is typically associated with the fertile window.
      </p>
    </div>
  );
}
