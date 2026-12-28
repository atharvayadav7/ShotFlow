import { describe, expect, it } from 'vitest';
import { projectListEmptyState } from './projectListState';

describe('projectListEmptyState', () => {
  it('keeps the first-project state when there are no projects', () => {
    expect(projectListEmptyState(0, 0, '')).toBe('no-projects');
  });

  it('shows a distinct state when a search has no matches', () => {
    expect(projectListEmptyState(2, 0, 'missing')).toBe('no-results');
  });

  it('has no empty state when projects match', () => {
    expect(projectListEmptyState(2, 1, 'found')).toBeNull();
  });
});
