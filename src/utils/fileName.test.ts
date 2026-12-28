import { expect, it } from 'vitest';
import { safeName } from './fileName';

it('keeps letters and numbers of every language', () => {
  expect(safeName('बारिश 2')).toBe('बारिश_2');
  expect(safeName('雨の日')).toBe('雨の日');
  expect(safeName('Café Été')).toBe('café_été');
});

it('replaces characters that are not allowed in file names', () => {
  expect(safeName('Ad: "Rain" / take 2')).toBe('ad___rain____take_2');
});

it('has a name for titles without letters', () => {
  expect(safeName('???')).toBe('shotflow_export');
  expect(safeName('')).toBe('shotflow_export');
});
