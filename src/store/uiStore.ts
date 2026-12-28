import { create } from 'zustand';
import type { ViewMode, ShotStatus, Priority } from '../types';
import { nextShotSelection } from '../utils/shotNavigation';

type ThemeMode = 'dark' | 'light';

// Initialize theme before first paint
const getInitialTheme = (): ThemeMode => {
  const stored = localStorage.getItem('shotflow-theme') as ThemeMode | null;
  if (stored) return stored;
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
};

const applyTheme = (mode: ThemeMode) => {
  if (mode === 'light') {
    document.documentElement.classList.add('light');
  } else {
    document.documentElement.classList.remove('light');
  }
  localStorage.setItem('shotflow-theme', mode);
};

// Apply on load
const initialTheme = getInitialTheme();
applyTheme(initialTheme);

interface UIStore {
  activeProjectId: string | null;
  viewMode: ViewMode;
  selectedShotIds: string[];
  activeShotId: string | null;
  activeShotRequest: number;
  isSidebarOpen: boolean;
  isTimelineOpen: boolean;
  isPresentationMode: boolean;
  isCommandPaletteOpen: boolean;
  searchQuery: string;
  filterTags: string[];
  filterStatus: ShotStatus | null;
  filterPriority: Priority | null;
  cardSize: 'sm' | 'md' | 'lg' | 'xl';
  theme: ThemeMode;

  // Actions
  setActiveProject: (id: string | null) => void;
  setViewMode: (mode: ViewMode) => void;
  setSelectedShots: (ids: string[]) => void;
  toggleShotSelection: (id: string) => void;
  setActiveShot: (id: string | null) => void;
  toggleSidebar: () => void;
  toggleTimeline: () => void;
  setPresentationMode: (on: boolean) => void;
  setCommandPalette: (on: boolean) => void;
  setSearchQuery: (q: string) => void;
  setFilterStatus: (s: ShotStatus | null) => void;
  setFilterPriority: (p: Priority | null) => void;
  setCardSize: (size: 'sm' | 'md' | 'lg' | 'xl') => void;
  toggleTheme: () => void;
  resetFilters: () => void;
}

export const useUIStore = create<UIStore>((set) => ({
  activeProjectId: null,
  viewMode: 'grid',
  selectedShotIds: [],
  activeShotId: null,
  activeShotRequest: 0,
  isSidebarOpen: true,
  isTimelineOpen: true,
  isPresentationMode: false,
  isCommandPaletteOpen: false,
  searchQuery: '',
  filterTags: [],
  filterStatus: null,
  filterPriority: null,
  cardSize: 'md',
  theme: initialTheme,

  setActiveProject: (id) => set({ activeProjectId: id, activeShotId: null, selectedShotIds: [] }),
  setViewMode: (mode) => set({ viewMode: mode }),
  setSelectedShots: (ids) => set({ selectedShotIds: ids }),
  toggleShotSelection: (id) =>
    set((s) => ({
      selectedShotIds: s.selectedShotIds.includes(id)
        ? s.selectedShotIds.filter((sid) => sid !== id)
        : [...s.selectedShotIds, id],
    })),
  setActiveShot: (id) => set((s) => nextShotSelection(s.activeShotRequest, id)),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  toggleTimeline: () => set((s) => ({ isTimelineOpen: !s.isTimelineOpen })),
  setPresentationMode: (on) => set({ isPresentationMode: on }),
  setCommandPalette: (on) => set({ isCommandPaletteOpen: on }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  setFilterStatus: (s) => set({ filterStatus: s }),
  setFilterPriority: (p) => set({ filterPriority: p }),
  setCardSize: (size) => set({ cardSize: size }),
  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      return { theme: next };
    }),
  resetFilters: () =>
    set({ searchQuery: '', filterTags: [], filterStatus: null, filterPriority: null }),
}));
