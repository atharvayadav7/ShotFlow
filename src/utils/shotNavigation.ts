export const nextShotSelection = (request: number, shotId: string | null) => ({
  activeShotId: shotId,
  activeShotRequest: request + 1,
  ...(shotId ? { viewMode: 'grid' as const } : {}),
});

export function scrollShotCardIntoView(card: Pick<HTMLElement, 'scrollIntoView'>) {
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

export function highlightShotCard(card: { classList: Pick<DOMTokenList, 'add' | 'remove'> }) {
  card.classList.add('shot-highlight');
  return () => card.classList.remove('shot-highlight');
}
