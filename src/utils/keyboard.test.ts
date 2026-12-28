import { describe, expect, it } from 'vitest';
import { matchesShortcutKey } from './keyboard';

describe('matchesShortcutKey', () => {
  it('matches letter keys regardless of Caps Lock', () => {
    expect(matchesShortcutKey('k', false, 'k')).toBe(true);
    expect(matchesShortcutKey('K', false, 'k')).toBe(true);
  });

  it('does not match shortcuts with Shift held', () => {
    expect(matchesShortcutKey('S', true, 's')).toBe(false);
  });
});
