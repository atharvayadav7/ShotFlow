import { afterEach, expect, it, vi } from 'vitest';
import { toBlob } from 'html-to-image';
import { DEFAULT_PROJECT_SETTINGS } from '../types';
import { exportToImage } from './exportUtils';

vi.mock('html-to-image', () => ({ toBlob: vi.fn() }));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it.each([
  { scrollWidth: 1024, scrollHeight: 1700, backgroundColor: 'rgb(245, 245, 245)' },
  { scrollWidth: 3400, scrollHeight: 480, backgroundColor: 'rgb(0, 0, 0)' },
])('exports the full $scrollWidth × $scrollHeight board on its theme background', async (size) => {
  vi.useFakeTimers();
  const { scrollWidth, scrollHeight, backgroundColor } = size;
  // Later shots fade in after staggered delays. A decorative loop never ends.
  const finished = new Promise<void>((resolve) => setTimeout(resolve, 900));
  const board = {
    clientWidth: 1024, clientHeight: 480, scrollWidth, scrollHeight,
    getAnimations: () => [
      { playState: 'running', effect: { getComputedTiming: () => ({ endTime: 900 }) }, finished },
      { playState: 'running', effect: { getComputedTiming: () => ({ endTime: Infinity }) }, finished: new Promise(() => {}) },
    ],
  };
  vi.stubGlobal('document', {
    body: {},
    fonts: { ready: Promise.resolve() },
    getElementById: (id: string) => id === 'shot-board-container' ? board : null,
  });
  vi.stubGlobal('getComputedStyle', () => ({ backgroundColor }));
  vi.mocked(toBlob).mockResolvedValue(new Blob());
  const exporting = exportToImage({
    id: 'p', title: 'Board', client: '', director: '', fps: 24, aspectRatio: '16:9',
    colorProfile: 'Rec.709', createdAt: 0, updatedAt: 0, tags: [], settings: DEFAULT_PROJECT_SETTINGS,
  });
  await vi.advanceTimersByTimeAsync(800);
  expect(toBlob).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(100);
  await exporting;
  expect(toBlob).toHaveBeenCalledWith(board, expect.objectContaining({
    width: scrollWidth, height: scrollHeight, backgroundColor,
  }));
});
