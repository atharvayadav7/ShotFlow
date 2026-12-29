import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../db/db';
import type { Project, Shot, Version, Asset, Media } from '../types';
import { withMedia } from '../utils/media';
import { DEFAULT_PROJECT_SETTINGS, DEFAULT_SHOT } from '../types';
import { toFrames } from '../utils/frames';

/** Marks a project as changed now, in the database. The result does the same for the loaded list. */
const touchProject = async (projectId: string) => {
  const updatedAt = Date.now();
  await db.projects.update(projectId, { updatedAt });
  return (projects: Project[]) => projects.map((p) => (p.id === projectId ? { ...p, updatedAt } : p));
};

// ─── Project Store ──────────────────────────────────────────────────────────

interface ProjectStore {
  // State
  projects: Project[];
  shots: Shot[];
  versions: Version[];
  assets: Asset[];
  isLoading: boolean;
  lastSaved: number | null;

  // Project Actions
  loadProjects: () => Promise<void>;
  createProject: (title: string, client?: string, director?: string) => Promise<string>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  duplicateProject: (id: string) => Promise<string>;

  // Shot Actions
  loadShots: (projectId: string) => Promise<void>;
  addShot: (projectId: string, data?: Partial<Shot>) => Promise<string>;
  updateShot: (shotId: string, updates: Partial<Shot>) => Promise<void>;
  addMedia: (shotId: string, items: Media[]) => Promise<void>;
  deleteShot: (shotId: string) => Promise<void>;
  duplicateShot: (shotId: string) => Promise<string>;
  reorderShots: (projectId: string, startIndex: number, endIndex: number) => Promise<void>;

  // Version Actions
  loadVersions: (projectId: string) => Promise<void>;
  saveVersion: (projectId: string, label: string) => Promise<void>;
  restoreVersion: (versionId: string) => Promise<void>;

  // Asset Actions
  loadAssets: (projectId: string) => Promise<void>;
  addAsset: (projectId: string, asset: Omit<Asset, 'id' | 'projectId'>) => Promise<string>;
  deleteAsset: (assetId: string) => Promise<void>;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: [],
  shots: [],
  versions: [],
  assets: [],
  isLoading: true,
  lastSaved: null,

  // ── Projects ────────────────────────────────────────────────────────────

  loadProjects: async () => {
    set({ isLoading: true });
    const projects = await db.projects.orderBy('updatedAt').reverse().toArray();
    set({ projects, isLoading: false });
  },

  createProject: async (title, client = '', director = '') => {
    const id = uuidv4();
    const now = Date.now();
    const project: Project = {
      id,
      title,
      client,
      director,
      fps: 24,
      aspectRatio: '16:9',
      colorProfile: 'Rec.709',
      createdAt: now,
      updatedAt: now,
      tags: [],
      settings: { ...DEFAULT_PROJECT_SETTINGS },
    };
    await db.projects.add(project);
    set((s) => ({ projects: [project, ...s.projects] }));
    return id;
  },

  updateProject: async (id, updates) => {
    const patched = { ...updates, updatedAt: Date.now() };
    await db.projects.update(id, patched);
    const { fps } = updates;
    if (fps) {
      await db.shots.where('projectId').equals(id).modify((shot) => { shot.durationFrames = toFrames(shot.duration, fps); });
    }
    set((s) => ({
      projects: s.projects.map((p) => (p.id === id ? { ...p, ...patched } : p)),
      shots: fps
        ? s.shots.map((sh) => (sh.projectId === id ? { ...sh, durationFrames: toFrames(sh.duration, fps) } : sh))
        : s.shots,
    }));
  },

  deleteProject: async (id) => {
    await db.projects.delete(id);
    await db.shots.where('projectId').equals(id).delete();
    await db.versions.where('projectId').equals(id).delete();
    await db.assets.where('projectId').equals(id).delete();
    set((s) => ({
      projects: s.projects.filter((p) => p.id !== id),
      shots: s.shots.filter((sh) => sh.projectId !== id),
      versions: [],
      assets: [],
    }));
  },

  duplicateProject: async (id) => {
    const src = await db.projects.get(id);
    if (!src) return '';
    const newId = uuidv4();
    const now = Date.now();
    const newProject: Project = {
      ...src,
      id: newId,
      title: `${src.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await db.projects.add(newProject);

    const srcShots = await db.shots.where('projectId').equals(id).toArray();
    const newShots = srcShots.map((s) => ({
      ...s,
      id: uuidv4(),
      projectId: newId,
      createdAt: now,
      updatedAt: now,
    }));
    await db.shots.bulkAdd(newShots);

    set((s) => ({ projects: [newProject, ...s.projects] }));
    return newId;
  },

  // ── Shots ───────────────────────────────────────────────────────────────

  loadShots: async (projectId) => {
    const shots = await db.shots.where('projectId').equals(projectId).sortBy('order');
    set({ shots });
  },

  addShot: async (projectId, data = {}) => {
    const { shots } = get();
    const projectShots = shots.filter((s) => s.projectId === projectId);
    const order = projectShots.length;
    const id = uuidv4();
    const now = Date.now();

    const project = await db.projects.get(projectId);
    const fps = project?.fps ?? 24;

    const shot: Shot = {
      ...DEFAULT_SHOT,
      ...data,
      id,
      projectId,
      order,
      title: data.title || `Shot ${order + 1}`,
      durationFrames: toFrames(data.duration ?? DEFAULT_SHOT.duration, fps),
      createdAt: now,
      updatedAt: now,
    };
    await db.shots.add(shot);
    const touched = await touchProject(projectId);
    set((s) => ({ shots: [...s.shots, shot], projects: touched(s.projects) }));
    return id;
  },

  updateShot: async (shotId, updates) => {
    const patched = { ...updates, updatedAt: Date.now() };
    const { shots, projects } = get();
    const projectId = shots.find((s) => s.id === shotId)?.projectId;
    if (updates.duration !== undefined) {
      patched.durationFrames = toFrames(updates.duration, projects.find((p) => p.id === projectId)?.fps ?? 24);
    }
    await db.shots.update(shotId, patched);
    const touched = projectId ? await touchProject(projectId) : (list: Project[]) => list;
    set((s) => ({
      projects: touched(s.projects),
      shots: s.shots.map((sh) => (sh.id === shotId ? { ...sh, ...patched } : sh)),
    }));
  },

  addMedia: async (shotId, items) => {
    // The shot as it is now, not as it was when the file window opened.
    const shot = get().shots.find((s) => s.id === shotId);
    if (shot) await get().updateShot(shotId, withMedia(shot, items));
  },

  deleteShot: async (shotId) => {
    const shot = get().shots.find((s) => s.id === shotId);
    if (!shot) return;
    await db.shots.delete(shotId);
    // Re-order remaining
    const remaining = get()
      .shots.filter((s) => s.projectId === shot.projectId && s.id !== shotId)
      .sort((a, b) => a.order - b.order);
    for (let i = 0; i < remaining.length; i++) {
      await db.shots.update(remaining[i].id, { order: i });
      remaining[i].order = i;
    }
    const touched = await touchProject(shot.projectId);
    set((s) => ({
      projects: touched(s.projects),
      shots: s.shots.filter((sh) => sh.id !== shotId).map((sh) =>
        sh.projectId === shot.projectId
          ? { ...sh, order: remaining.find((r) => r.id === sh.id)?.order ?? sh.order }
          : sh
      ),
    }));
  },

  duplicateShot: async (shotId) => {
    const src = get().shots.find((s) => s.id === shotId);
    if (!src) return '';
    const id = uuidv4();
    const now = Date.now();
    const newShot: Shot = {
      ...src,
      id,
      order: src.order + 0.5, // temp order to insert right after
      title: `${src.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    await db.shots.add(newShot);

    // Re-order
    const allShots = [...get().shots.filter((s) => s.projectId === src.projectId), newShot]
      .sort((a, b) => a.order - b.order);
    for (let i = 0; i < allShots.length; i++) {
      await db.shots.update(allShots[i].id, { order: i });
      allShots[i].order = i;
    }
    const touched = await touchProject(src.projectId);
    set((s) => ({
      projects: touched(s.projects),
      shots: [...s.shots.filter((sh) => sh.projectId !== src.projectId), ...allShots],
    }));
    return id;
  },

  reorderShots: async (projectId, startIndex, endIndex) => {
    const projectShots = get()
      .shots.filter((s) => s.projectId === projectId)
      .sort((a, b) => a.order - b.order);
    const [moved] = projectShots.splice(startIndex, 1);
    projectShots.splice(endIndex, 0, moved);

    for (let i = 0; i < projectShots.length; i++) {
      await db.shots.update(projectShots[i].id, { order: i });
      projectShots[i].order = i;
    }
    const touched = await touchProject(projectId);
    set((s) => ({
      projects: touched(s.projects),
      shots: [...s.shots.filter((sh) => sh.projectId !== projectId), ...projectShots],
    }));
  },

  // ── Versions ────────────────────────────────────────────────────────────

  loadVersions: async (projectId) => {
    const versions = await db.versions
      .where('projectId')
      .equals(projectId)
      .reverse()
      .sortBy('timestamp');
    set({ versions });
  },

  saveVersion: async (projectId, label) => {
    const project = await db.projects.get(projectId);
    const shots = await db.shots.where('projectId').equals(projectId).toArray();
    if (!project) return;

    const id = uuidv4();
    const version: Version = {
      id,
      projectId,
      label,
      timestamp: Date.now(),
      snapshot: JSON.stringify({ project, shots }),
      thumbnail: shots[0]?.thumbnail ?? '',
      changesSummary: `${shots.length} shots`,
    };
    await db.versions.add(version);

    // Keep max 20 versions
    const all = await db.versions.where('projectId').equals(projectId).sortBy('timestamp');
    if (all.length > 20) {
      const toDelete = all.slice(0, all.length - 20);
      await db.versions.bulkDelete(toDelete.map((v) => v.id));
    }

    set((s) => ({ versions: [version, ...s.versions].slice(0, 20), lastSaved: Date.now() }));
  },

  restoreVersion: async (versionId) => {
    const version = await db.versions.get(versionId);
    if (!version) return;
    await get().saveVersion(version.projectId, 'Before restore');
    const { project, shots } = JSON.parse(version.snapshot) as {
      project: Project;
      shots: Shot[];
    };
    await db.projects.put(project);
    await db.shots.where('projectId').equals(project.id).delete();
    await db.shots.bulkAdd(shots);
    set((s) => ({
      projects: s.projects.map((p) => (p.id === project.id ? project : p)),
      shots,
    }));
  },

  // ── Assets ──────────────────────────────────────────────────────────────

  loadAssets: async (projectId) => {
    const assets = await db.assets.where('projectId').equals(projectId).toArray();
    set({ assets });
  },

  addAsset: async (projectId, assetData) => {
    const id = uuidv4();
    const asset: Asset = { ...assetData, id, projectId };
    await db.assets.add(asset);
    set((s) => ({ assets: [...s.assets, asset] }));
    return id;
  },

  deleteAsset: async (assetId) => {
    await db.assets.delete(assetId);
    set((s) => ({ assets: s.assets.filter((a) => a.id !== assetId) }));
  },
}));
