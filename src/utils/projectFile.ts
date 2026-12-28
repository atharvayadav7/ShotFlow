import { v4 as uuidv4 } from 'uuid';
import { DEFAULT_PROJECT_SETTINGS, DEFAULT_SHOT } from '../types';
import type { Media, Project, Shot } from '../types';

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Keeps the values of `raw` that have the same type as in `defaults`, and fills in the rest. */
const withDefaults = <T extends object>(defaults: T, raw: Json): T => {
  const out = { ...defaults } as Record<string, unknown>;
  for (const [key, fallback] of Object.entries(defaults)) {
    const value = raw[key];
    if (value === undefined) continue;
    if (fallback === null ? typeof value === 'string' : Array.isArray(fallback) ? Array.isArray(value) : typeof value === typeof fallback) {
      out[key] = value;
    }
  }
  return out as T;
};

const positive = (n: number, fallback: number) => (Number.isFinite(n) && n > 0 ? n : fallback);

/**
 * Reads the text of a .shotflow.json file. Throws when it is not a ShotFlow project.
 * Missing or damaged fields get their default value, so an old or hand-edited file still opens.
 */
export const parseProjectFile = (text: string): { project: Project; shots: Shot[] } => {
  const json: unknown = JSON.parse(text);
  if (!isObject(json) || !isObject(json.project) || !Array.isArray(json.shots)) {
    throw new Error('This is not a ShotFlow project file');
  }

  const now = Date.now();
  const project = withDefaults<Project>(
    {
      id: uuidv4(), title: 'Imported project', client: '', director: '', fps: 24,
      aspectRatio: '16:9', colorProfile: 'Rec.709', createdAt: now, updatedAt: now,
      tags: [], settings: { ...DEFAULT_PROJECT_SETTINGS },
    },
    json.project,
  );
  project.fps = positive(project.fps, 24);

  const ids = new Set<string>();
  const shots = json.shots.filter(isObject).map((raw, order) => {
    const shot = withDefaults<Shot>(
      { ...DEFAULT_SHOT, id: uuidv4(), projectId: project.id, order, createdAt: now, updatedAt: now },
      raw,
    );
    if (ids.has(shot.id)) shot.id = uuidv4();
    ids.add(shot.id);
    const duration = positive(shot.duration, DEFAULT_SHOT.duration);
    return {
      ...shot,
      projectId: project.id,
      duration,
      durationFrames: Math.round(duration * project.fps),
      tags: shot.tags.filter((t) => typeof t === 'string'),
      media: shot.media.filter((m): m is Media => isObject(m) && typeof m.data === 'string'),
    };
  });
  shots.sort((a, b) => a.order - b.order);
  return { project, shots: shots.map((s, order) => ({ ...s, order })) };
};
