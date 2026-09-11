import type { Flow } from '../../domain/types';

const CHIP_ROW = 'flex flex-wrap gap-2';
const CHIP =
  'min-h-tap cursor-pointer rounded-full border border-border bg-surface px-3.5 font-semibold text-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white';

const FLOW_CHIPS: Array<{ value: Flow; label: string }> = [
  { value: 'spotting', label: 'Spotting' },
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
  { value: 'super_heavy', label: 'Super heavy' },
];

export function FlowPicker({
  value,
  disabled,
  onChange,
}: {
  value: Flow | null;
  disabled: boolean;
  onChange: (flow: Flow | null) => void;
}) {
  return (
    <div className={CHIP_ROW} role="group" aria-label="Flow">
      {FLOW_CHIPS.map((chip) => (
        <button
          key={chip.value}
          type="button"
          className={CHIP}
          aria-pressed={value === chip.value}
          data-flow={chip.value}
          onClick={() => onChange(chip.value)}
          disabled={disabled}
        >
          {chip.label}
        </button>
      ))}
      <button
        type="button"
        className={CHIP}
        data-flow="clear"
        onClick={() => onChange(null)}
      >
        Clear
      </button>
    </div>
  );
}
