import type { Media, Shot } from '../types';

export const supportedMediaFiles = (files: File[]): File[] =>
  files.filter((file) => file.type.startsWith('image/') || file.type.startsWith('video/'));

const readAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** Reads picture and video files in the order in which they were chosen. */
export const readMediaFiles = (files: File[]): Promise<Media[]> =>
  Promise.all(files.map(async (file) => {
    const data = await readAsDataUrl(file);
    const isVideo = file.type.startsWith('video/');
    return {
      id: crypto.randomUUID(), type: isVideo ? 'video' : 'image', name: file.name, size: file.size,
      data, thumbnail: isVideo ? '' : data, width: 0, height: 0, order: 0, tags: [], metadata: {},
    } satisfies Media;
  }));

/** The media fields of a shot after adding `items`. The first picture becomes the thumbnail if there is none. */
export const withMedia = (shot: Pick<Shot, 'media' | 'thumbnail'>, items: Media[]): Pick<Shot, 'media' | 'thumbnail'> => ({
  media: [...shot.media, ...items.map((item, i) => ({ ...item, order: shot.media.length + i }))],
  thumbnail: shot.thumbnail || items.find((item) => item.type === 'image')?.data || null,
});
