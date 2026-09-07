import { describe, it, expect } from 'vitest';
import { parseIsoDate } from '../../src/domain/dates';
import { selectedDateFromQuery } from '../../src/ui/today/selectedDate';

describe('selectedDateFromQuery', () => {
  const today = parseIsoDate('2026-09-07');

  it('defaults to today when the query is missing', () => {
    expect(selectedDateFromQuery(null, today)).toBe(today);
  });

  it('reads a valid YYYY-MM-DD query date', () => {
    expect(selectedDateFromQuery('2026-03-08', today)).toBe('2026-03-08');
  });

  it('falls back to today for invalid query dates', () => {
    expect(selectedDateFromQuery('nope', today)).toBe(today);
    expect(selectedDateFromQuery('', today)).toBe(today);
    expect(selectedDateFromQuery('2026/03/08', today)).toBe(today);
  });
});
