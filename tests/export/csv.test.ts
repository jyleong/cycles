import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import type { DayLog } from '../../src/domain/types';
import { daysToCsv } from '../../src/export/csv';

const HEADER =
  'date,flow,mucus,intercourse,intercourse_protection,symptoms,tags,note';

function day(overrides: Partial<DayLog> & Pick<DayLog, 'date'>): DayLog {
  return {
    flow: null,
    mucus: null,
    mucusSensation: null,
    intercourse: null,
    intercourseProtection: null,
    symptoms: [],
    tags: [],
    note: '',
    updatedAt: '2026-03-01T12:00:00.000Z',
    ...overrides,
  };
}

describe('daysToCsv', () => {
  it('emits the exact header and an empty-row body with a trailing newline', () => {
    expect(daysToCsv([])).toBe(`${HEADER}\n`);
  });

  it('maps null scalars to empty cells and JSON-encodes symptoms/tags', () => {
    const csv = daysToCsv([
      day({
        date: parseIsoDate('2026-01-02'),
        flow: 'light',
        mucus: 'egg_white',
        intercourse: 1,
        intercourseProtection: 'condom',
        symptoms: [{ id: 'cramps', intensity: 'mild' }],
        tags: ['travel'],
        note: 'ok',
      }),
      day({ date: parseIsoDate('2026-01-01') }),
    ]);

    const lines = csv.split('\n');
    expect(lines[0]).toBe(HEADER);
    // Sorted ascending by date; nulls → empty; [] → "[]"
    expect(lines[1]).toBe('2026-01-01,,,,,[],[],');
    expect(lines[2]).toBe(
      '2026-01-02,light,egg_white,1,condom,"[{""id"":""cramps"",""intensity"":""mild""}]","[""travel""]",ok',
    );
    expect(lines[3]).toBe('');
    expect(csv.endsWith('\n')).toBe(true);
  });

  it('RFC4180-quotes notes with commas', () => {
    const csv = daysToCsv([
      day({
        date: parseIsoDate('2026-02-01'),
        note: 'hello, world',
      }),
    ]);
    expect(csv).toBe(`${HEADER}\n2026-02-01,,,,,[],[],"hello, world"\n`);
  });

  it('RFC4180-doubles quotes inside notes', () => {
    const csv = daysToCsv([
      day({
        date: parseIsoDate('2026-02-02'),
        note: 'she said "hi"',
      }),
    ]);
    expect(csv).toBe(`${HEADER}\n2026-02-02,,,,,[],[],"she said ""hi"""\n`);
  });

  it('RFC4180-quotes notes with newlines', () => {
    const csv = daysToCsv([
      day({
        date: parseIsoDate('2026-02-03'),
        note: 'line1\nline2',
      }),
    ]);
    expect(csv).toBe(`${HEADER}\n2026-02-03,,,,,[],[],"line1\nline2"\n`);
  });
});
