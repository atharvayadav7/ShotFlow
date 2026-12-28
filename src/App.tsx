import { useEffect } from 'react';
import { Header } from './components/layout/Header';
import { CommandPalette } from './components/layout/CommandPalette';
import { Dashboard } from './pages/Dashboard';
import { ShotGrid } from './components/shots/ShotGrid';
import { Timeline } from './components/timeline/Timeline';
import { PresentationMode } from './components/presentation/PresentationMode';
import { useUIStore } from './store/uiStore';
import { useProjectStore } from './store/projectStore';
import { useKeyboard } from './hooks/useKeyboard';
import { Toaster } from 'sonner';
import { AnimatePresence } from 'framer-motion';

function App() {
  const { activeProjectId, isPresentationMode } = useUIStore();
  const { loadProjects, loadShots, loadVersions } = useProjectStore();

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Every way of opening a project (dashboard, search, import, new) ends up here.
  useEffect(() => {
    if (!activeProjectId) return;
    loadShots(activeProjectId);
    loadVersions(activeProjectId);
  }, [activeProjectId, loadShots, loadVersions]);

  useKeyboard();

  return (
    <div className="h-screen w-screen flex flex-col bg-void-black text-void-text overflow-hidden">
      <Header />
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeProjectId ? (
          <>
            <ShotGrid />
            <Timeline />
          </>
        ) : (
          <Dashboard />
        )}
      </main>

      {/* Overlays */}
      <AnimatePresence>
        {isPresentationMode && <PresentationMode />}
      </AnimatePresence>
      <CommandPalette />

      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          className: 'font-mono text-xs',
          style: {
            background: '#111111',
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#FFFFFF',
          },
        }}
      />
    </div>
  );
}

export default App;
