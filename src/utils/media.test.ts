import { describe, expect, it } from 'vitest';
import { supportedMediaFiles } from './media';

describe('supportedMediaFiles', () => {
  it('keeps image and video files and ignores other types', () => {
    const files = [
      { name: 'frame.png', type: 'image/png' },
      { name: 'clip.mp4', type: 'video/mp4' },
      { name: 'notes.txt', type: 'text/plain' },
    ] as File[];

    expect(supportedMediaFiles(files).map((file) => file.name)).toEqual([
      'frame.png',
      'clip.mp4',
    ]);
  });
});
