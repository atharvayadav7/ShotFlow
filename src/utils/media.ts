import type { Media, Shot } from '../types';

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

/** Keep the chosen cover unless the removed file was its last remaining picture. */
export const withoutMedia = (shot: Pick<Shot, 'media' | 'thumbnail'>, mediaId: string): Pick<Shot, 'media' | 'thumbnail'> => {
  const removed = shot.media.find((item) => item.id === mediaId);
  if (!removed) return { media: shot.media, thumbnail: shot.thumbnail };

  const media = shot.media.filter((item) => item.id !== mediaId);
  const keepThumbnail = shot.thumbnail && (removed.data !== shot.thumbnail
    || media.some((item) => item.type === 'image' && item.data === shot.thumbnail));
  const thumbnail = keepThumbnail ? shot.thumbnail : media.find((item) => item.type === 'image')?.data ?? null;
  return { media, thumbnail };
};
