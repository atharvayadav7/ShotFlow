/** A file name from a title: keeps letters and numbers of every language, replaces everything else. */
export const safeName = (title: string): string => {
  const name = title.replace(/[^\p{L}\p{M}\p{N}]/gu, '_').toLowerCase();
  return /[\p{L}\p{N}]/u.test(name) ? name : 'shotflow_export';
};
