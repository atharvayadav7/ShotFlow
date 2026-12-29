import { useState, useEffect, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  Search, Plus, Play, FileJson, FileText, Image as ImageIcon,
  Table, Film, ArrowRight
} from 'lucide-react';
import { useProjectStore } from '../../store/projectStore';
import { useUIStore } from '../../store/uiStore';
import { exportToJSON, exportToPDF, exportToImage, exportToCSV } from '../../utils/exportUtils';

interface CommandItem {
  id: string;
  label: string;
  category: string;
  icon: React.ReactNode;
  action: () => void;
  shortcut?: string;
}

/** Mounted only while open, so every opening starts with an empty search. */
export const CommandPalette = () => {
  const isOpen = useUIStore((s) => s.isCommandPaletteOpen);
  return isOpen ? <Palette /> : null;
};

const Palette = () => {
  const { projects, shots, addShot } = useProjectStore();
  const {
    setCommandPalette, activeProjectId,
    setActiveProject, setPresentationMode, setViewMode, setActiveShot
  } = useUIStore();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const project = projects.find((p) => p.id === activeProjectId);
  const projectShots = shots
    .filter((s) => s.projectId === activeProjectId)
    .sort((a, b) => a.order - b.order);

  const commands = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];

    // Actions
    if (activeProjectId) {
      items.push({
        id: 'add-shot', label: 'Add Shot', category: 'Actions',
        icon: <Plus size={14} />,
        action: () => { addShot(activeProjectId); setCommandPalette(false); },
        shortcut: '⌘N',
      });
      items.push({
        id: 'present', label: 'Enter Presentation Mode', category: 'Actions',
        icon: <Play size={14} />,
        action: () => {
          if (projectShots.length > 0) setPresentationMode(true);
          else toast.error('Add shots before presenting');
          setCommandPalette(false);
        },
        shortcut: '⌘P',
      });
    }

    // Export
    if (project) {
      items.push({
        id: 'export-json', label: 'Export JSON', category: 'Export',
        icon: <FileJson size={14} />,
        action: () => { exportToJSON(project); setCommandPalette(false); },
      });
      items.push({
        id: 'export-pdf', label: 'Export PDF', category: 'Export',
        icon: <FileText size={14} />,
        action: () => { exportToPDF(project); setCommandPalette(false); },
        shortcut: '⌘E',
      });
      items.push({
        id: 'export-png', label: 'Export Board PNG', category: 'Export',
        icon: <ImageIcon size={14} />,
        action: () => { exportToImage(project); setCommandPalette(false); },
      });
      items.push({
        id: 'export-csv', label: 'Export CSV', category: 'Export',
        icon: <Table size={14} />,
        action: () => { exportToCSV(project); setCommandPalette(false); },
      });
    }

    // Views
    if (activeProjectId) {
      items.push({ id: 'view-grid', label: 'Grid View', category: 'Views', icon: <Film size={14} />, action: () => { setViewMode('grid'); setCommandPalette(false); }, shortcut: 'G' });
      items.push({ id: 'view-list', label: 'List View', category: 'Views', icon: <Film size={14} />, action: () => { setViewMode('list'); setCommandPalette(false); }, shortcut: 'L' });
      items.push({ id: 'view-storyboard', label: 'Storyboard View', category: 'Views', icon: <Film size={14} />, action: () => { setViewMode('storyboard'); setCommandPalette(false); }, shortcut: 'S' });
      items.push({ id: 'view-timeline', label: 'Timeline View', category: 'Views', icon: <Film size={14} />, action: () => { setViewMode('timeline'); setCommandPalette(false); }, shortcut: 'T' });
    }

    // The first five while the field is empty, all of them once something is typed
    (query ? projectShots : projectShots.slice(0, 5)).forEach((shot) => {
      items.push({
        id: `shot-${shot.id}`,
        label: `${shot.title} — Shot #${shot.order + 1}`,
        category: 'Shots',
        icon: <ArrowRight size={14} />,
        action: () => { setActiveShot(shot.id); setCommandPalette(false); },
      });
    });

    // Projects
    (query ? projects : projects.slice(0, 5)).forEach((p) => {
      items.push({
        id: `project-${p.id}`,
        label: p.title,
        category: 'Projects',
        icon: <Film size={14} />,
        action: () => { setActiveProject(p.id); setCommandPalette(false); },
      });
    });

    return items;
  }, [query, activeProjectId, project, projectShots, projects, addShot, setCommandPalette, setPresentationMode, setViewMode, setActiveShot, setActiveProject]);

  const filtered = query
    ? commands.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
    : commands;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, filtered.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].action();
      } else if (e.key === 'Escape') {
        setCommandPalette(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [filtered, selectedIndex, setCommandPalette]);

  // Group by category
  const categories = [...new Set(filtered.map((c) => c.category))];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[15vh]"
      onClick={() => setCommandPalette(false)}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -10 }}
        className="w-full max-w-lg bg-void-elevated border border-void-border rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-void-border">
          <Search size={16} className="text-void-text-muted flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            placeholder="Search actions, shots, projects..."
            className="flex-1 bg-transparent outline-none text-sm text-void-text placeholder:text-void-text-muted"
          />
          <kbd className="text-[10px] text-void-text-muted bg-void-surface px-1.5 py-0.5 rounded border border-void-border font-mono">ESC</kbd>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <p className="text-center text-void-text-muted text-sm py-8">No results found</p>
          ) : (
            categories.map((cat) => (
              <div key={cat}>
                <div className="px-4 pt-3 pb-1">
                  <span className="void-label text-[10px]">{cat}</span>
                </div>
                {filtered.filter((c) => c.category === cat).map((item) => {
                  const globalIdx = filtered.indexOf(item);
                  return (
                    <button
                      key={item.id}
                      onClick={item.action}
                      onMouseEnter={() => setSelectedIndex(globalIdx)}
                      className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors ${
                        globalIdx === selectedIndex
                          ? 'bg-accent-blue/10 text-void-text'
                          : 'text-void-text-secondary hover:bg-void-hover'
                      }`}
                    >
                      <span className="text-void-text-muted">{item.icon}</span>
                      <span className="flex-1 text-left truncate">{item.label}</span>
                      {item.shortcut && (
                        <kbd className="text-[10px] text-void-text-muted bg-void-surface px-1.5 py-0.5 rounded border border-void-border font-mono">
                          {item.shortcut}
                        </kbd>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
