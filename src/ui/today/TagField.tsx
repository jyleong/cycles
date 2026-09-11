import { useState, type FormEvent, type KeyboardEvent } from 'react';
import type { CustomTag } from '../../domain/types';

const CHIP_ROW = 'flex flex-wrap gap-2';
const CHIP =
  'min-h-tap cursor-pointer rounded-full border border-border bg-surface px-3.5 font-semibold text-ink aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white disabled:cursor-not-allowed disabled:opacity-45';

export function TagField({
  selected,
  catalog,
  onChange,
  onEnsureTag,
}: {
  selected: string[];
  catalog: CustomTag[];
  onChange: (labels: string[]) => void;
  onEnsureTag: (label: string) => CustomTag;
}) {
  const [draft, setDraft] = useState('');
  const visible = catalog.filter((t) => !t.archived);

  function isSelected(label: string): boolean {
    return selected.some((s) => s.toLowerCase() === label.toLowerCase());
  }

  function toggle(label: string) {
    if (isSelected(label)) {
      onChange(selected.filter((s) => s.toLowerCase() !== label.toLowerCase()));
    } else {
      onChange([...selected, label]);
    }
  }

  function addDraft() {
    const label = draft.trim();
    if (label.length === 0) return;
    const tag = onEnsureTag(label);
    if (!isSelected(tag.label)) {
      onChange([...selected, tag.label]);
    }
    setDraft('');
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    addDraft();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      e.preventDefault();
      addDraft();
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {visible.length > 0 ? (
        <div className={CHIP_ROW} role="group" aria-label="Tags">
          {visible.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className={CHIP}
              aria-pressed={isSelected(tag.label)}
              data-tag={tag.id}
              onClick={() => toggle(tag.label)}
            >
              {tag.label}
            </button>
          ))}
        </div>
      ) : null}
      <form onSubmit={onSubmit}>
        <label
          className="mb-1.5 block text-[0.8125rem] font-semibold text-muted"
          htmlFor="tag-input"
        >
          Add tag
        </label>
        <div className="flex items-stretch gap-2">
          <input
            id="tag-input"
            type="text"
            className="min-h-tap flex-1 rounded-lg border border-border bg-surface px-3 text-ink"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            placeholder="Type a tag"
          />
          <button
            type="submit"
            className={CHIP}
            disabled={draft.trim().length === 0}
          >
            Add
          </button>
        </div>
      </form>
    </div>
  );
}
