import type { Shot } from '../types';

const HEADERS = [
  'Shot #', 'Scene', 'Title', 'Duration (s)', 'Shot Type', 'Camera Movement',
  'Lens', 'Lighting', 'Status', 'Priority', 'Tags', 'Notes',
  'Aperture', 'Colour Tone', 'Dialogue', 'Sound Design', 'VFX Notes',
];

export const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '');

/**
 * Quotes one CSV field. Text starting with = + - @ gets a leading apostrophe,
 * so a spreadsheet shows it as text and never runs it as a formula.
 */
export const csvField = (value: string | number): string => {
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};

export const shotsToCsv = (shots: Shot[]): string => {
  const rows = shots.map((s, i) => [
    i + 1, s.scene, s.title, s.duration, s.shotType, s.cameraMovement,
    s.lens, s.lighting, s.status, s.priority, s.tags.join('; '), stripHtml(s.notes),
    s.aperture, s.colorTone, s.dialogue, s.soundDesign, s.vfxNotes,
  ]);
  return [HEADERS, ...rows].map((row) => row.map(csvField).join(',')).join('\r\n');
};
