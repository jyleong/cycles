import { useState, type FormEvent, type KeyboardEvent } from 'react';
import type { CustomTag } from '../../domain/types';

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
    <div className="tag-field">
      {visible.length > 0 ? (
        <div className="chip-row" role="group" aria-label="Tags">
          {visible.map((tag) => (
            <button
              key={tag.id}
              type="button"
              className="chip"
              aria-pressed={isSelected(tag.label)}
              data-tag={tag.id}
              onClick={() => toggle(tag.label)}
            >
              {tag.label}
            </button>
          ))}
        </div>
      ) : null}
      <form className="tag-field__add" onSubmit={onSubmit}>
        <label className="tag-field__label" htmlFor="tag-input">
          Add tag
        </label>
        <div className="tag-field__row">
          <input
            id="tag-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            placeholder="Type a tag"
          />
          <button type="submit" className="chip" disabled={draft.trim().length === 0}>
            Add
          </button>
        </div>
      </form>
    </div>
  );
}
