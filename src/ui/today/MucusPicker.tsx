import type { DayLog } from '../../domain/types';

const CHIP_ROW = 'flex flex-wrap gap-2';
const CHIP =
  'min-h-tap cursor-pointer rounded-full border border-border bg-surface px-3.5 font-semibold text-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white';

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
  disabled,
  onChange,
}: {
  value: DayLog['mucus'];
  disabled: boolean;
  onChange: (mucus: DayLog['mucus']) => void;
}) {
  return (
    <div>
      <div className={CHIP_ROW} role="group" aria-label="Cervical mucus">
        {MUCUS_CHIPS.map((chip) => (
          <button
            key={chip.value}
            type="button"
            className={CHIP}
            aria-pressed={value === chip.value}
            data-mucus={chip.value}
            onClick={() => onChange(chip.value)}
            disabled={disabled}
          >
            {chip.label}
          </button>
        ))}
        <button
          type="button"
          className={CHIP}
          data-mucus="clear"
          onClick={() => onChange(null)}
          disabled={disabled}
        >
          Clear
        </button>
      </div>
      <p className="mt-2 text-[0.8125rem] leading-[1.35] text-muted">
        Egg-white / stretchy is typically associated with the fertile window.
      </p>
    </div>
  );
}
