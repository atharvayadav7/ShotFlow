export const normalizeDuration = (value: string): number => {
  const duration = Number(value);
  return Number.isFinite(duration) ? Math.max(0.5, duration) : 0.5;
};
