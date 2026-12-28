export type ProjectListEmptyState = 'no-projects' | 'no-results' | null;

export const projectListEmptyState = (
  projectCount: number,
  matchingProjectCount: number,
  searchQuery: string,
): ProjectListEmptyState => {
  if (matchingProjectCount > 0) return null;
  if (searchQuery.trim()) return 'no-results';
  return projectCount === 0 ? 'no-projects' : null;
};
