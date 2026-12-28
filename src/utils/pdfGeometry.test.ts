import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_PROJECT_SETTINGS, DEFAULT_SHOT } from '../types';
import type { Media, Project, Shot } from '../types';

const mocks = vi.hoisted(() => ({
  shots: [] as unknown[],
  document: null as import('jspdf').jsPDF | null,
  save: vi.fn(),
  error: vi.fn(),
  pageWidth: 0,
  pageHeight: 0,
}));

vi.mock('../db/db', () => ({
  db: { shots: { where: () => ({ equals: () => ({ sortBy: async () => mocks.shots }) }) } },
}));
vi.mock('file-saver', () => ({ saveAs: mocks.save }));
vi.mock('sonner', () => ({ toast: { loading: vi.fn(), success: vi.fn(), error: mocks.error } }));
vi.mock('jspdf', async (importOriginal) => {
  const real = await importOriginal<typeof import('jspdf')>();
  const observeDocument = (doc: import('jspdf').jsPDF) => {
    mocks.pageWidth = doc.internal.pageSize.getWidth();
    mocks.pageHeight = doc.internal.pageSize.getHeight();
    vi.spyOn(doc, 'addImage');
    vi.spyOn(doc, 'text');
    mocks.document = doc;
  };
  return {
    ...real,
    jsPDF: class extends real.jsPDF {
      constructor() {
        super();
        observeDocument(this);
      }
    },
  };
});

import { exportToPDF } from './exportUtils';

// Original solid-color PNGs with dimensions matching each synthetic case.
const images: Record<string, string> = {
  '10x10': 'iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAADUlEQVR4nGNgGAWkAwABNgABVtF/yAAAAABJRU5ErkJggg==',
  '6x12': 'iVBORw0KGgoAAAANSUhEUgAAAAYAAAAMCAIAAADONVt5AAAADElEQVR4nGNgGP4AAADkAAGft2+xAAAAAElFTkSuQmCC',
  '24x6': 'iVBORw0KGgoAAAANSUhEUgAAABgAAAAGCAIAAABWyclEAAAADklEQVR4nGNgGAVDDwAAAbYAAfYNWKEAAAAASUVORK5CYII=',
  '16x9': 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAJCAIAAAC0SDtlAAAADklEQVR4nGNgGAVDEgAAAbkAAftY4pIAAAAASUVORK5CYII=',
};

const project: Project = {
  id: 'p', title: 'Synthetic', client: '', director: '', fps: 24, aspectRatio: '16:9',
  colorProfile: 'sRGB', createdAt: 0, updatedAt: 0, tags: [], settings: DEFAULT_PROJECT_SETTINGS,
};

describe('PDF image geometry', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    ['square', 10, 10],
    ['portrait', 6, 12],
    ['panoramic', 24, 6],
    ['16:9 baseline', 16, 9],
  ])('preserves %s proportions and leaves room for text', async (_name, width, height) => {
    const data = `data:image/png;base64,${images[`${width}x${height}`]}`;
    const media: Media = { id: 'm', type: 'image', name: 'synthetic', size: 1, data, thumbnail: '', width, height, order: 0, tags: [], metadata: {} };
    const shot: Shot = { ...DEFAULT_SHOT, id: 's', projectId: 'p', order: 0, createdAt: 0, updatedAt: 0, media: [media], thumbnail: data, notes: 'Synthetic note' };
    mocks.shots = [shot];

    await exportToPDF(project);

    expect(mocks.error).not.toHaveBeenCalled();
    expect(mocks.save).toHaveBeenCalledOnce();
    const doc = mocks.document;
    expect(doc).not.toBeNull();
    if (!doc) throw new Error('PDF was not constructed');
    const addImage = vi.mocked(doc.addImage);
    const text = vi.mocked(doc.text);
    expect(addImage).toHaveBeenCalledOnce();
    const imageArgs: readonly unknown[] = addImage.mock.calls[0];
    const [, , x, y, imageWidth, imageHeight] = imageArgs;
    if (typeof x !== 'number' || typeof y !== 'number' || typeof imageWidth !== 'number' || typeof imageHeight !== 'number') {
      throw new Error('Expected numeric image geometry');
    }
    expect(imageWidth / imageHeight).toBeCloseTo(width / height, 5);
    expect(x).toBeGreaterThanOrEqual(15);
    expect(x + imageWidth).toBeLessThanOrEqual(mocks.pageWidth - 15 + 1e-8);
    const notes = text.mock.calls.find(([content]) => content === 'Notes');
    expect(notes).toBeDefined();
    expect(notes![2]).toBeGreaterThan(y + imageHeight);
    expect(notes![2]).toBeLessThan(mocks.pageHeight - 10);
    if (height > width) expect(imageHeight).toBeLessThan(240);
    if (width === 16) {
      expect(imageWidth).toBeCloseTo(mocks.pageWidth - 30, 8);
      expect(imageHeight).toBeCloseTo((mocks.pageWidth - 30) * 9 / 16, 8);
    }
  });
});
