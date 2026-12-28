export const matchesShortcutKey = (
  key: string,
  shiftKey: boolean,
  expected: string,
): boolean => !shiftKey && key.toLowerCase() === expected;
