import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play, Pause, SkipBack, SkipForward, Square, Repeat,
  X
} from 'lucide-react';
import { useProjectStore } from '../../store/projectStore';
import { useUIStore } from '../../store/uiStore';

export const PresentationMode = () => {
  const { shots, projects } = useProjectStore();
  const { activeProjectId, isPresentationMode, setPresentationMode } = useUIStore();

  const project = projects.find((p) => p.id === activeProjectId);
  const projectShots = shots
    .filter((s) => s.projectId === activeProjectId)
    .sort((a, b) => a.order - b.order);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loopMode, setLoopMode] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [showControls, setShowControls] = useState(true);
  const timerRef = useRef<number | null>(null);
  const controlsTimeout = useRef<number | null>(null);

  const currentShot = projectShots[currentIndex];

  // Playback timer
  useEffect(() => {
    if (!isPlaying || !currentShot) return;

    const interval = 50; // 50ms ticks
    timerRef.current = window.setInterval(() => {
      setElapsed((prev) => {
        const next = prev + (interval / 1000) * speed;
        if (next >= currentShot.duration) {
          // Advance to next shot
          if (currentIndex < projectShots.length - 1) {
            setCurrentIndex((i) => i + 1);
            return 0;
          } else if (loopMode) {
            setCurrentIndex(0);
            return 0;
          } else {
            setIsPlaying(false);
            return currentShot.duration;
          }
        }
        return next;
      });
    }, interval);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, currentIndex, currentShot, projectShots.length, loopMode, speed]);

  // Auto-hide controls
  const handleMouseMove = useCallback(() => {
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = window.setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  }, [isPlaying]);

  // Keyboard controls
  useEffect(() => {
    if (!isPresentationMode) return;
    const handleKey = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          setIsPlaying((p) => !p);
          break;
        case 'ArrowRight':
          if (currentIndex < projectShots.length - 1) {
            setCurrentIndex((i) => i + 1);
            setElapsed(0);
          }
          break;
        case 'ArrowLeft':
          if (currentIndex > 0) {
            setCurrentIndex((i) => i - 1);
            setElapsed(0);
          }
          break;
        case 'Escape':
          setPresentationMode(false);
          setIsPlaying(false);
          break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isPresentationMode, currentIndex, projectShots.length, setPresentationMode]);

  if (!isPresentationMode || !project || projectShots.length === 0) return null;

  const primaryMedia = currentShot?.media.find((m) => m.data === currentShot.thumbnail) || currentShot?.media[0];
  const progress = currentShot ? (elapsed / currentShot.duration) * 100 : 0;
  const totalDuration = projectShots.reduce((a, s) => a + s.duration, 0);
  const elapsedTotal = projectShots.slice(0, currentIndex).reduce((a, s) => a + s.duration, 0) + elapsed;

  const formatTC = (sec: number, fps: number = 24) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = Math.floor(sec % 60);
    const f = Math.floor((sec % 1) * fps);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] bg-black flex flex-col"
      onMouseMove={handleMouseMove}
    >
      {/* Main content area */}
      <div className="flex-1 flex items-center justify-center relative overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="w-full h-full flex items-center justify-center"
          >
            {primaryMedia ? (
              primaryMedia.type === 'video' ? (
                <video
                  src={primaryMedia.data}
                  autoPlay
                  muted
                  loop
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <img
                  src={primaryMedia.data}
                  alt={currentShot?.title}
                  className="max-w-full max-h-full object-contain"
                />
              )
            ) : (
              <div className="text-void-text-muted text-2xl font-mono">
                {currentShot?.title || 'No Media'}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Title overlay */}
        <AnimatePresence>
          {showControls && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute top-6 left-6 right-6 flex items-start justify-between"
            >
              <div>
                <h2 className="text-white text-xl font-medium">{currentShot?.title}</h2>
                {currentShot?.scene && (
                  <p className="text-white/50 text-sm font-mono mt-1">Scene {currentShot.scene}</p>
                )}
              </div>
              <div className="text-right">
                <p className="text-white/80 font-mono text-sm">
                  Shot {currentIndex + 1} / {projectShots.length}
                </p>
                <p className="text-white/40 font-mono text-xs mt-1">
                  {formatTC(elapsedTotal, project.fps)} / {formatTC(totalDuration, project.fps)}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Shot progress bar */}
      <div className="w-full h-1 bg-white/10">
        <motion.div
          className="h-full bg-accent-blue"
          style={{ width: `${progress}%` }}
          transition={{ duration: 0.05 }}
        />
      </div>

      {/* Controls */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="flex items-center justify-between px-6 py-4 bg-black/80 backdrop-blur-md"
          >
            {/* Timecode */}
            <div className="w-40">
              <span className="font-mono text-sm text-white/60">
                {formatTC(elapsed, project.fps)}
              </span>
            </div>

            {/* Playback controls */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => { setCurrentIndex(0); setElapsed(0); setIsPlaying(false); }}
                className="p-2 text-white/60 hover:text-white transition-colors"
                title="Stop"
              >
                <Square size={16} />
              </button>
              <button
                onClick={() => { if (currentIndex > 0) { setCurrentIndex(i => i - 1); setElapsed(0); } }}
                className="p-2 text-white/60 hover:text-white transition-colors"
                title="Previous shot"
              >
                <SkipBack size={18} />
              </button>
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className="p-3 rounded-full bg-white text-black hover:bg-white/90 transition-colors"
                title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
              >
                {isPlaying ? <Pause size={20} /> : <Play size={20} />}
              </button>
              <button
                onClick={() => { if (currentIndex < projectShots.length - 1) { setCurrentIndex(i => i + 1); setElapsed(0); } }}
                className="p-2 text-white/60 hover:text-white transition-colors"
                title="Next shot"
              >
                <SkipForward size={18} />
              </button>
              <button
                onClick={() => setLoopMode(!loopMode)}
                className={`p-2 transition-colors ${loopMode ? 'text-accent-blue' : 'text-white/40 hover:text-white/60'}`}
                title={`Loop: ${loopMode ? 'ON' : 'OFF'}`}
              >
                <Repeat size={16} />
              </button>
            </div>

            {/* Right controls */}
            <div className="w-40 flex items-center justify-end gap-3">
              <select
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="bg-transparent text-white/60 text-xs font-mono border border-white/10 rounded px-2 py-1 outline-none"
                title="Playback speed"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1x</option>
                <option value={2}>2x</option>
              </select>
              <button
                onClick={() => { setPresentationMode(false); setIsPlaying(false); }}
                className="p-2 text-white/40 hover:text-white transition-colors"
                title="Exit (Esc)"
              >
                <X size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global progress */}
      <div className="w-full h-0.5 bg-white/5">
        <div
          className="h-full bg-white/20 transition-all"
          style={{ width: `${(elapsedTotal / totalDuration) * 100}%` }}
        />
      </div>
    </motion.div>
  );
};
