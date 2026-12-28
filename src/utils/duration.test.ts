import { describe, expect, it } from 'vitest';
import { normalizeDuration } from './duration';

describe('normalizeDuration', () => {
  it('applies the minimum after editing is committed', () => {
    expect(normalizeDuration('')).toBe(0.5);
    expect(normalizeDuration('0')).toBe(0.5);
    expect(normalizeDuration('3')).toBe(3);
  });
});
