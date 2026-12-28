import { expect, it } from 'vitest';
import { parseTags } from './tags';

it('splits text into tags without empty and repeated ones', () => {
  expect(parseTags('night, rain ,, slow motion, night,')).toEqual(['night', 'rain', 'slow motion']);
  expect(parseTags(' , ')).toEqual([]);
});
