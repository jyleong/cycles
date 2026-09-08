import { describe, it, expect } from 'vitest';
import { isSymptomVisible } from '../../src/ui/today/isSymptomVisible';

describe('isSymptomVisible', () => {
  it('treats null as all visible', () => {
    expect(isSymptomVisible('anxious', null)).toBe(true);
    expect(isSymptomVisible('cramps', null)).toBe(true);
  });

  it('treats missing (undefined) as all visible', () => {
    expect(isSymptomVisible('anxious', undefined)).toBe(true);
  });

  it('hides all when the list is empty', () => {
    expect(isSymptomVisible('anxious', [])).toBe(false);
    expect(isSymptomVisible('cramps', [])).toBe(false);
  });

  it('shows only ids present in the list', () => {
    const visible = ['cramps', 'happy'];
    expect(isSymptomVisible('cramps', visible)).toBe(true);
    expect(isSymptomVisible('happy', visible)).toBe(true);
    expect(isSymptomVisible('anxious', visible)).toBe(false);
    expect(isSymptomVisible('headache', visible)).toBe(false);
  });
});
