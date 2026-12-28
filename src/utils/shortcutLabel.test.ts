import { describe, expect, it } from 'vitest';
import { shortcutLabel } from './shortcutLabel';

describe('shortcut labels', () => {
  it('uses Command on macOS', () => {
    expect(shortcutLabel('K', 'MacIntel')).toBe('⌘K');
  });

  it.each(['Win32', 'Linux x86_64', ''])('uses Ctrl on "%s"', (platform) => {
    expect(shortcutLabel('S', platform)).toBe('Ctrl+S');
  });
});
