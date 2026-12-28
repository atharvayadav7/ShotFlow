export function shortcutLabel(key: string, platform = globalThis.navigator?.platform ?? '') {
  return platform.startsWith('Mac') ? `⌘${key}` : `Ctrl+${key}`;
}
