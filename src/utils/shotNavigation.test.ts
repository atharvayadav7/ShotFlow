import { describe, expect, it, vi } from 'vitest';
import { highlightShotCard, nextShotSelection, scrollShotCardIntoView } from './shotNavigation';

describe('shot navigation', () => {
  it('issues a fresh request when the same shot is selected again', () => {
    const first = nextShotSelection(0, 'shot-1');
    const second = nextShotSelection(first.activeShotRequest, 'shot-1');

    expect(first).toEqual({ viewMode: 'grid', activeShotId: 'shot-1', activeShotRequest: 1 });
    expect(second).toEqual({ viewMode: 'grid', activeShotId: 'shot-1', activeShotRequest: 2 });
  });

  it('does not change the view when clearing the active shot', () => {
    expect(nextShotSelection(1, null)).not.toHaveProperty('viewMode');
  });

  it('smoothly centers the target card', () => {
    const scrollIntoView = vi.fn();
    scrollShotCardIntoView({ scrollIntoView });

    expect(scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
  });

  it('removes its temporary highlight when cleared', () => {
    const classes = new Set(['ring-accent-blue']);
    const classList = {
      add: (...tokens: string[]) => tokens.forEach((token) => classes.add(token)),
      remove: (...tokens: string[]) => tokens.forEach((token) => classes.delete(token)),
    };
    const clearHighlight = highlightShotCard({ classList });

    expect(classes.has('shot-highlight')).toBe(true);
    clearHighlight();
    expect([...classes]).toEqual(['ring-accent-blue']);
  });
});
