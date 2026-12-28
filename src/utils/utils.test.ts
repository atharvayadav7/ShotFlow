import { describe, expect, it } from 'vitest';
import { DEFAULT_SHOT } from '../types';
import type { Media, Shot } from '../types';
import { csvField, shotsToCsv } from './csv';
import { withMedia } from './media';
import { parseProjectFile } from './projectFile';

const shot = (data: Partial<Shot>): Shot => ({
  ...DEFAULT_SHOT, id: 'a', projectId: 'p', order: 0, createdAt: 0, updatedAt: 0, ...data,
});

describe('CSV export', () => {
  it('keeps quotes, commas and line breaks inside one field', () => {
    expect(csvField('He said "go", then\nleft')).toBe('"He said ""go"", then\nleft"');
  });

  it('writes a formula-like title as plain text', () => {
    expect(csvField('=1+1')).toBe('"\'=1+1"');
    expect(csvField(-5)).toBe('"-5"');
  });

  it('appends the additional production fields after the existing columns', () => {
    const filled = shot({ aperture: 'f/4', colorTone: 'Warm', dialogue: '"Ready?",\nGo', soundDesign: '=SUM(A1)', vfxNotes: 'Remove wires' });
    const empty = shot({ aperture: '', colorTone: '', dialogue: '', soundDesign: '', vfxNotes: '' });
    const [header, first, second] = shotsToCsv([filled, empty]).split('\r\n');
    expect(header).toBe('"Shot #","Scene","Title","Duration (s)","Shot Type","Camera Movement","Lens","Lighting","Status","Priority","Tags","Notes","Aperture","Colour Tone","Dialogue","Sound Design","VFX Notes"');
    expect(first.endsWith(',"f/4","Warm","""Ready?"",\nGo","\'=SUM(A1)","Remove wires"')).toBe(true);
    expect(second.endsWith(',"","","","",""')).toBe(true);
  });

  it('writes one numbered row per shot without HTML in the notes', () => {
    const lines = shotsToCsv([shot({ title: 'The "hero" shot', notes: '<b>Slow</b> push', tags: ['a', 'b'] })]).split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('"1","","The ""hero"" shot","5"');
    expect(lines[1]).toContain('"a; b","Slow push"');
  });
});

describe('project import', () => {
  it('rejects files that are not a project', () => {
    expect(() => parseProjectFile('{"hello":1}')).toThrow('not a ShotFlow project');
    expect(() => parseProjectFile('nope')).toThrow();
  });

  it('fills missing and wrong fields with defaults', () => {
    const { project, shots } = parseProjectFile(JSON.stringify({
      project: { id: 'p1', title: 'Ad', fps: 0 },
      shots: [{ id: 's', title: 'One', duration: -3, tags: 'oops', media: [null, { data: 5 }] }, 7],
    }));
    expect(project).toMatchObject({ id: 'p1', title: 'Ad', fps: 24, client: '' });
    expect(shots).toHaveLength(1);
    expect(shots[0]).toMatchObject({ projectId: 'p1', duration: 5, durationFrames: 120, tags: [], media: [] });
  });

  it('repairs repeated ids and keeps the saved order', () => {
    const { shots } = parseProjectFile(JSON.stringify({
      project: { id: 'p1' },
      shots: [{ id: 's', title: 'Second', order: 1 }, { id: 's', title: 'First', order: 0 }],
    }));
    expect(shots.map((s) => s.title)).toEqual(['First', 'Second']);
    expect(new Set(shots.map((s) => s.id)).size).toBe(2);
  });

  it('gives back exactly what was exported', () => {
    const { project } = parseProjectFile('{"project":{"id":"p"},"shots":[]}');
    const original = shot({ title: 'Wide', tags: ['x'], thumbnail: 'data:image/png;base64,AA' });
    expect(parseProjectFile(JSON.stringify({ project, shots: [original] })).shots).toEqual([original]);
  });
});

describe('adding media', () => {
  const media = (type: Media['type'], data: string): Media => ({
    id: data, type, name: data, size: 1, data, thumbnail: '', width: 0, height: 0, order: 0, tags: [], metadata: {},
  });

  it('keeps every chosen file in order and uses the first picture as thumbnail', () => {
    const result = withMedia({ media: [media('video', 'old')], thumbnail: null }, [media('video', 'v'), media('image', 'a'), media('image', 'b')]);
    expect(result.media.map((m) => [m.data, m.order])).toEqual([['old', 0], ['v', 1], ['a', 2], ['b', 3]]);
    expect(result.thumbnail).toBe('a');
  });

  it('keeps the thumbnail that is already set', () => {
    expect(withMedia({ media: [], thumbnail: 'x' }, [media('image', 'a')]).thumbnail).toBe('x');
  });
});
