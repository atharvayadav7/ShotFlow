import { useState, useRef } from 'react';
import {
  ArrowLeft, Save, Download, History, Play, Search,
  Settings, Grid3X3, List, Film, Clock, Columns3,
  FileJson, FileText, Image as ImageIcon, Table, Upload, X, Sun, Moon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { shortcutLabel } from '../../utils/shortcutLabel';
import { useProjectStore } from '../../store/projectStore';
import { useUIStore } from '../../store/uiStore';
import { exportToJSON, exportToPDF, exportToImage, exportToCSV, importFromJSON } from '../../utils/exportUtils';
import { db } from '../../db/db';
import { toast } from 'sonner';
import { playSound } from '../../utils/sound';
import type { Project } from '../../types';

export const Header = () => {
  const { projects, shots, saveVersion, updateProject } = useProjectStore();
  const {
    activeProjectId, setActiveProject, viewMode, setViewMode,
    setPresentationMode, setCommandPalette, theme, toggleTheme
  } = useUIStore();
  const [showExport, setShowExport] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  const project = projects.find((p) => p.id === activeProjectId);
  const projectShots = shots.filter((s) => s.projectId === activeProjectId).sort((a, b) => a.order - b.order);
  const totalDuration = projectShots.reduce((acc, s) => acc + s.duration, 0);
  const versions = useProjectStore((s) => s.versions);

  const handleSave = async () => {
    if (!activeProjectId) return;
    playSound('save');
    await saveVersion(activeProjectId, 'Manual save');
    toast.success('Version saved');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      toast.loading('Importing project...', { id: 'import' });
      const { project: proj, shots: importedShots } = await importFromJSON(file);
      const existing = await db.projects.get(proj.id);
      if (existing && !confirm(`"${existing.title}" already exists here. Replace it with the imported file?`)) {
        toast.dismiss('import');
        if (importRef.current) importRef.current.value = '';
        return;
      }
      await db.projects.put(proj);
      await db.shots.where('projectId').equals(proj.id).delete();
      await db.shots.bulkAdd(importedShots);
      await useProjectStore.getState().loadProjects();
      setActiveProject(proj.id);
      await useProjectStore.getState().loadShots(proj.id);
      playSound('success');
      toast.success(`Imported "${proj.title}" — ${importedShots.length} shots loaded`, { id: 'import' });
    } catch (err) {
      console.error(err);
      toast.error('Failed to import project. Check file format.', { id: 'import' });
    }
    if (importRef.current) importRef.current.value = '';
  };

  const handleRestore = async (versionId: string) => {
    if (confirm('Restore this version? Your current state is saved in the version history first.')) {
      await useProjectStore.getState().restoreVersion(versionId);
      if (activeProjectId) await useProjectStore.getState().loadShots(activeProjectId);
      toast.success('Version restored');
      setShowHistory(false);
    }
  };

  const formatTimecode = (seconds: number) => {
    const fps = project?.fps ?? 24;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const f = Math.floor((seconds % 1) * fps);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
  };

  // Dashboard mode header
  if (!project) {
    return (
      <header className="h-14 border-b border-void-border bg-void-surface flex items-center px-5 justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <Film size={20} className="text-accent-blue" />
          <span className="text-sm font-medium tracking-tight">ShotFlow</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => importRef.current?.click()}
            className="void-button text-xs"
            title="Import Project"
          >
            <Upload size={14} />
            Import
          </button>
          <input ref={importRef} type="file" accept=".json,.shotflow" className="hidden" onChange={handleImport} />
        </div>
      </header>
    );
  }

  return (
    <>
      <header className="h-14 border-b border-void-border bg-void-surface flex items-center px-5 gap-3 flex-shrink-0 relative z-50">
        {/* Back */}
        <button onClick={() => setActiveProject(null)} className="void-button p-2" title="Back to projects">
          <ArrowLeft size={16} />
        </button>

        {/* Project Title */}
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="text-sm font-medium truncate max-w-[200px]">{project.title}</h1>
          {project.client && <span className="void-label text-[10px] hidden md:inline">{project.client}</span>}
        </div>

        {/* Timecode & Meta */}
        <div className="hidden lg:flex items-center gap-4 ml-4 px-4 border-l border-void-border">
          <div className="void-timecode" title="Total Duration">{formatTimecode(totalDuration)}</div>
          <span className="void-label text-[10px]">{projectShots.length} shots</span>
          <span className="void-label text-[10px]">{project.fps} fps</span>
          <span className="void-label text-[10px]">{project.aspectRatio}</span>
        </div>

        <div className="flex-1" />

        {/* View Mode Toggle */}
        <div className="hidden md:flex items-center gap-1 mr-2 border border-void-border rounded-lg p-0.5">
          {[
            { mode: 'grid' as const, icon: Grid3X3, label: 'Grid (G)' },
            { mode: 'list' as const, icon: List, label: 'List (L)' },
            { mode: 'storyboard' as const, icon: Columns3, label: 'Storyboard (S)' },
            { mode: 'timeline' as const, icon: Clock, label: 'Timeline (T)' },
          ].map(({ mode, icon: Icon, label }) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`p-1.5 rounded-md transition-all ${viewMode === mode ? 'bg-void-elevated text-void-text' : 'text-void-text-muted hover:text-void-text-secondary'}`}
              title={label}
            >
              <Icon size={14} />
            </button>
          ))}
        </div>

        {/* Search */}
        <button onClick={() => setCommandPalette(true)} className="void-button p-2" title={`Search (${shortcutLabel('K')})`}>
          <Search size={14} />
        </button>

        {/* Save */}
        <button onClick={handleSave} className="void-button p-2" title={`Save version (${shortcutLabel('S')})`}>
          <Save size={14} />
        </button>

        {/* Import */}
        <button onClick={() => importRef.current?.click()} className="void-button p-2" title="Import project">
          <Upload size={14} />
        </button>
        <input ref={importRef} type="file" accept=".json,.shotflow" className="hidden" onChange={handleImport} />

        {/* Export */}
        <div className="relative">
          <button onClick={() => { setShowExport(!showExport); setShowHistory(false); setShowSettings(false); }} className="void-button p-2" title="Export">
            <Download size={14} />
          </button>
          <AnimatePresence>
            {showExport && (
              <motion.div
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                className="absolute top-full right-0 mt-2 w-52 bg-void-elevated border border-void-border rounded-xl p-2 z-50"
              >
                {[
                  { icon: FileJson, label: 'JSON (Project File)', action: () => { playSound('export'); exportToJSON(project); } },
                  { icon: FileText, label: 'PDF (Client Ready)', action: () => { playSound('export'); exportToPDF(project); } },
                  { icon: ImageIcon, label: 'PNG (Board Image)', action: () => { playSound('export'); exportToImage(project); } },
                  { icon: Table, label: 'CSV (Spreadsheet)', action: () => { playSound('export'); exportToCSV(project); } },
                ].map(({ icon: Icon, label, action }) => (
                  <button
                    key={label}
                    onClick={() => { action(); setShowExport(false); }}
                    className="w-full flex items-center gap-3 px-3 py-2 text-xs text-void-text-secondary hover:text-void-text hover:bg-void-hover rounded-lg transition-colors"
                  >
                    <Icon size={14} /> {label}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* History */}
        <div className="relative">
          <button
            onClick={() => { setShowHistory(!showHistory); setShowExport(false); setShowSettings(false); }}
            className="void-button p-2"
            title="Version History"
          >
            <History size={14} />
          </button>
          <AnimatePresence>
            {showHistory && (
              <motion.div
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                className="absolute top-full right-0 mt-2 w-72 bg-void-elevated border border-void-border rounded-xl p-3 z-50 max-h-80 overflow-y-auto"
              >
                <h4 className="void-label text-[10px] mb-3">Version History</h4>
                {versions.length === 0 ? (
                  <p className="text-void-text-muted text-xs py-4 text-center">No saved versions yet. Save one with {shortcutLabel('S')}.</p>
                ) : (
                  versions.map((v) => (
                    <div key={v.id} className="flex items-center justify-between py-2 border-b border-void-border last:border-0">
                      <div>
                        <p className="text-xs text-void-text">{v.label}</p>
                        <p className="text-[10px] text-void-text-muted font-mono">
                          {new Date(v.timestamp).toLocaleString()} · {v.changesSummary}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRestore(v.id)}
                        className="text-[10px] text-accent-blue hover:underline"
                      >
                        Restore
                      </button>
                    </div>
                  ))
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Present */}
        <button
          onClick={() => {
            if (projectShots.length === 0) { toast.error('Add shots before presenting'); return; }
            playSound('present');
            setPresentationMode(true);
          }}
          className="void-button void-button-accent p-2"
          title={`Present (${shortcutLabel('P')})`}
        >
          <Play size={14} />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={() => { toggleTheme(); playSound('click'); }}
          className="void-button p-2"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
        </button>

        {/* Settings */}
        <div className="relative">
          <button
            onClick={() => { setShowSettings(!showSettings); setShowExport(false); setShowHistory(false); }}
            className="void-button p-2"
            title="Project Settings"
          >
            <Settings size={14} />
          </button>
          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }}
                className="absolute top-full right-0 mt-2 w-72 bg-void-elevated border border-void-border rounded-xl p-4 z-50"
              >
                <div className="flex items-center justify-between mb-4">
                  <h4 className="void-label text-[10px]">Project Settings</h4>
                  <button onClick={() => setShowSettings(false)} className="text-void-text-muted hover:text-void-text"><X size={14} /></button>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="void-label text-[9px] block mb-1">FPS</label>
                    <select
                      value={project.fps}
                      onChange={(e) => updateProject(project.id, { fps: Number(e.target.value) })}
                      className="void-input w-full text-xs"
                    >
                      {[12, 24, 25, 29.97, 30, 60, 120].map((f) => (
                        <option key={f} value={f}>{f} fps</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="void-label text-[9px] block mb-1">Aspect Ratio</label>
                    <select
                      value={project.aspectRatio}
                      onChange={(e) => updateProject(project.id, { aspectRatio: e.target.value as Project['aspectRatio'] })}
                      className="void-input w-full text-xs"
                    >
                      {['16:9', '2.35:1', '2.39:1', '1.85:1', '1:1', '4:3', '9:16'].map((ar) => (
                        <option key={ar} value={ar}>{ar}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="void-label text-[9px] block mb-1">Color Profile</label>
                    <select
                      value={project.colorProfile}
                      onChange={(e) => updateProject(project.id, { colorProfile: e.target.value as Project['colorProfile'] })}
                      className="void-input w-full text-xs"
                    >
                      {['Rec.709', 'DCI-P3', 'sRGB', 'Rec.2020'].map((cp) => (
                        <option key={cp} value={cp}>{cp}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="void-label text-[9px] block mb-1">Project Title</label>
                    <input
                      value={project.title}
                      onChange={(e) => updateProject(project.id, { title: e.target.value })}
                      className="void-input w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="void-label text-[9px] block mb-1">Client</label>
                    <input
                      value={project.client}
                      onChange={(e) => updateProject(project.id, { client: e.target.value })}
                      className="void-input w-full text-xs"
                    />
                  </div>
                  <div>
                    <label className="void-label text-[9px] block mb-1">Director</label>
                    <input
                      value={project.director}
                      onChange={(e) => updateProject(project.id, { director: e.target.value })}
                      className="void-input w-full text-xs"
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Click outside to close dropdowns */}
      {(showExport || showHistory || showSettings) && (
        <div className="fixed inset-0 z-40" onClick={() => { setShowExport(false); setShowHistory(false); setShowSettings(false); }} />
      )}
    </>
  );
};
