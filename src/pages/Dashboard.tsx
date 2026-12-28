import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Film, Plus, Clock, Trash2, Copy,
  ChevronRight, Search
} from 'lucide-react';
import { useProjectStore } from '../store/projectStore';
import { useUIStore } from '../store/uiStore';
import type { Project } from '../types';
import { toast } from 'sonner';
import { projectListEmptyState } from '../utils/projectListState';

export const Dashboard = () => {
  const { projects, isLoading, loadProjects, createProject, deleteProject, duplicateProject } = useProjectStore();
  const { setActiveProject } = useUIStore();
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newClient, setNewClient] = useState('');
  const [newDirector, setNewDirector] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'name'>('date');

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    const id = await createProject(newTitle.trim(), newClient.trim(), newDirector.trim());
    setNewTitle('');
    setNewClient('');
    setNewDirector('');
    setShowCreate(false);
    setActiveProject(id);
    toast.success('Project created');
  };

  const handleOpen = (project: Project) => setActiveProject(project.id);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Delete this project and all its data?')) {
      await deleteProject(id);
      toast.success('Project deleted');
    }
  };

  const handleDuplicate = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    await duplicateProject(id);
    toast.success('Project duplicated');
  };

  const filtered = projects
    .filter((p) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return p.title.toLowerCase().includes(q) || p.client.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.title.localeCompare(b.title);
      return b.updatedAt - a.updatedAt;
    });

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const emptyState = projectListEmptyState(projects.length, filtered.length, searchQuery);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-6xl mx-auto px-8 py-12">
        {/* Header */}
        <div className="flex items-end justify-between mb-12">
          <div>
            <h1 className="text-3xl font-medium tracking-tight text-void-text">Projects</h1>
            <p className="text-void-text-muted text-sm mt-2 font-mono">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="void-button void-button-primary text-sm"
          >
            <Plus size={16} />
            New Project
          </button>
        </div>

        {/* Search & Sort */}
        <div className="flex items-center gap-3 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-void-text-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              className="void-input w-full pl-9 text-sm"
            />
          </div>
          <div className="flex gap-1 void-label">
            <button
              onClick={() => setSortBy('date')}
              className={`px-3 py-1.5 rounded-md text-xs transition-colors ${sortBy === 'date' ? 'bg-void-elevated text-void-text' : 'text-void-text-muted hover:text-void-text-secondary'}`}
            >
              Recent
            </button>
            <button
              onClick={() => setSortBy('name')}
              className={`px-3 py-1.5 rounded-md text-xs transition-colors ${sortBy === 'name' ? 'bg-void-elevated text-void-text' : 'text-void-text-muted hover:text-void-text-secondary'}`}
            >
              A–Z
            </button>
          </div>
        </div>

        {/* Create Project Modal */}
        <AnimatePresence>
          {showCreate && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="void-card p-6 mb-8"
            >
              <h3 className="text-sm font-medium mb-4 tracking-tight">New Project</h3>
              <div className="grid grid-cols-3 gap-4 mb-4">
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Project title"
                  className="void-input"
                  autoFocus
                  onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                />
                <input
                  type="text"
                  value={newClient}
                  onChange={(e) => setNewClient(e.target.value)}
                  placeholder="Client (optional)"
                  className="void-input"
                />
                <input
                  type="text"
                  value={newDirector}
                  onChange={(e) => setNewDirector(e.target.value)}
                  placeholder="Director (optional)"
                  className="void-input"
                />
              </div>
              <div className="flex gap-2">
                <button onClick={handleCreate} className="void-button void-button-primary text-xs">Create</button>
                <button onClick={() => setShowCreate(false)} className="void-button text-xs">Cancel</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Project Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="void-card h-48 animate-pulse" />
            ))}
          </div>
        ) : emptyState ? (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="w-16 h-16 rounded-2xl bg-void-elevated flex items-center justify-center mb-6">
              <Film size={28} className="text-void-text-muted" />
            </div>
            {emptyState === 'no-results' ? (
              <>
                <h2 className="text-lg font-medium text-void-text-secondary mb-2">No projects found</h2>
                <p className="text-void-text-muted text-sm mb-6 max-w-xs">
                  No projects match your search. Try another search or clear it.
                </p>
                <button onClick={() => setSearchQuery('')} className="void-button text-sm">
                  Clear search
                </button>
              </>
            ) : (
              <>
                <h2 className="text-lg font-medium text-void-text-secondary mb-2">No projects yet</h2>
                <p className="text-void-text-muted text-sm mb-6 max-w-xs">
                  Create your first project to start building your storyboard.
                </p>
                <button onClick={() => setShowCreate(true)} className="void-button void-button-primary text-sm">
                  <Plus size={16} />
                  Create Project
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((project) => (
              <motion.div
                key={project.id}
                layout
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                onClick={() => handleOpen(project)}
                className="void-card p-5 cursor-pointer group relative"
              >
                {/* Thumbnail placeholder */}
                <div className="w-full h-28 rounded-lg bg-void-elevated mb-4 flex items-center justify-center overflow-hidden border border-void-border">
                  <Film size={24} className="text-void-text-muted" />
                </div>

                {/* Info */}
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-medium text-void-text truncate">{project.title}</h3>
                    {project.client && (
                      <p className="text-xs text-void-text-muted mt-1 truncate">{project.client}</p>
                    )}
                  </div>
                  <ChevronRight size={14} className="text-void-text-muted mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                {/* Meta row */}
                <div className="flex items-center gap-3 mt-3 pt-3 border-t border-void-border">
                  <span className="void-label text-[10px]">{project.fps} FPS</span>
                  <span className="void-label text-[10px]">{project.aspectRatio}</span>
                  <span className="void-label text-[10px] ml-auto">
                    <Clock size={10} className="inline mr-1" />
                    {formatDate(project.updatedAt)}
                  </span>
                </div>

                {/* Hover actions */}
                <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleDuplicate(e, project.id)}
                    className="p-1.5 rounded-md bg-void-surface border border-void-border hover:border-void-border-hover text-void-text-muted hover:text-void-text transition-all"
                    title="Duplicate"
                  >
                    <Copy size={12} />
                  </button>
                  <button
                    onClick={(e) => handleDelete(e, project.id)}
                    className="p-1.5 rounded-md bg-void-surface border border-void-border hover:border-accent-red text-void-text-muted hover:text-accent-red transition-all"
                    title="Delete"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
