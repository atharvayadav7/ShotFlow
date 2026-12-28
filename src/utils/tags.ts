/** Splits comma-separated text into tags, without empty and repeated ones. */
export const parseTags = (text: string): string[] =>
  [...new Set(text.split(',').map((t) => t.trim()).filter(Boolean))];
