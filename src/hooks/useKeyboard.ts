import { useEffect } from 'react';
import { useUIStore } from '../store/uiStore';
import { useProjectStore } from '../store/projectStore';
import { exportToPDF } from '../utils/exportUtils';
import { toast } from 'sonner';
import { matchesShortcutKey } from '../utils/keyboard';

export const useKeyboard = () => {
  const {
    activeProjectId, setCommandPalette, setPresentationMode,
    setViewMode, isPresentationMode,
  } = useUIStore();
  const { addShot, shots, saveVersion, projects } = useProjectStore();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Don't fire if inside an input/textarea/select
      const tag = (e.target as HTMLElement).tagName;
      const isInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Presentation mode handles its own keys
      if (isPresentationMode) return;

      // Command palette
      if (ctrlOrMeta && matchesShortcutKey(e.key, e.shiftKey, 'k')) {
        e.preventDefault();
        setCommandPalette(true);
        return;
      }
      if (e.key === '/' && !isInput) {
        e.preventDefault();
        setCommandPalette(true);
        return;
      }

      // Save
      if (ctrlOrMeta && matchesShortcutKey(e.key, e.shiftKey, 's')) {
        e.preventDefault();
        if (activeProjectId) {
          saveVersion(activeProjectId, 'Manual save');
          toast.success('Version saved');
        }
        return;
      }

      // New shot
      if (ctrlOrMeta && matchesShortcutKey(e.key, e.shiftKey, 'n')) {
        e.preventDefault();
        if (activeProjectId) {
          addShot(activeProjectId);
          toast.success('Shot added');
        }
        return;
      }

      // Present
      if (ctrlOrMeta && matchesShortcutKey(e.key, e.shiftKey, 'p')) {
        e.preventDefault();
        if (activeProjectId) {
          const projectShots = shots.filter((s) => s.projectId === activeProjectId);
          if (projectShots.length > 0) setPresentationMode(true);
          else toast.error('Add shots before presenting');
        }
        return;
      }

      // Export PDF
      if (ctrlOrMeta && matchesShortcutKey(e.key, e.shiftKey, 'e')) {
        e.preventDefault();
        const project = projects.find((p) => p.id === activeProjectId);
        if (project) exportToPDF(project);
        return;
      }

      // View modes (only when not in an input)
      if (!isInput && !ctrlOrMeta && activeProjectId) {
        switch (e.key.toLowerCase()) {
          case 'g': setViewMode('grid'); break;
          case 'l': setViewMode('list'); break;
          case 's': setViewMode('storyboard'); break;
          case 't': setViewMode('timeline'); break;
        }
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeProjectId, isPresentationMode, addShot, saveVersion, projects, shots, setCommandPalette, setPresentationMode, setViewMode]);
};
