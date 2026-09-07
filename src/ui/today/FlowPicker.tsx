import type { Flow } from '../../domain/types';

const FLOW_CHIPS: Array<{ value: Flow; label: string }> = [
  { value: 'spotting', label: 'Spotting' },
  { value: 'light', label: 'Light' },
  { value: 'medium', label: 'Medium' },
  { value: 'heavy', label: 'Heavy' },
  { value: 'super_heavy', label: 'Super heavy' },
];

export function FlowPicker({
  value,
  onChange,
}: {
  value: Flow | null;
  onChange: (flow: Flow | null) => void;
}) {
  return (
    <div className="chip-row" role="group" aria-label="Flow">
      {FLOW_CHIPS.map((chip) => (
        <button
          key={chip.value}
          type="button"
          className="chip"
          aria-pressed={value === chip.value}
          data-flow={chip.value}
          onClick={() => onChange(chip.value)}
        >
          {chip.label}
        </button>
      ))}
      <button
        type="button"
        className="chip"
        data-flow="clear"
        onClick={() => onChange(null)}
      >
        Clear
      </button>
    </div>
  );
}
