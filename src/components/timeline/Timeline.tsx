import { motion } from 'framer-motion';
import { useProjectStore } from '../../store/projectStore';
import { useUIStore } from '../../store/uiStore';
import { STATUS_COLORS } from '../../types';

export const Timeline = () => {
  const { shots, projects } = useProjectStore();
  const { activeProjectId, isTimelineOpen, setActiveShot } = useUIStore();

  const project = projects.find((p) => p.id === activeProjectId);
  const projectShots = shots
    .filter((s) => s.projectId === activeProjectId)
    .sort((a, b) => a.order - b.order);

  if (!project || projectShots.length === 0 || !isTimelineOpen) return null;

  const totalDuration = projectShots.reduce((acc, s) => acc + s.duration, 0);
  const fps = project.fps;

  const formatTC = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const f = Math.floor((sec % 1) * fps);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
  };

  return (
    <div className="h-28 w-full bg-void-surface border-t border-void-border flex flex-col justify-center px-6 flex-shrink-0">
      {/* Labels */}
      <div className="flex justify-between text-void-text-muted mb-2">
        <span className="void-timecode text-[10px]">00:00:00</span>
        <span className="text-xs font-mono text-void-text">
          Total: {formatTC(totalDuration)} · {Math.round(totalDuration * fps)} frames
        </span>
        <span className="void-timecode text-[10px]">{formatTC(totalDuration)}</span>
      </div>

      {/* Timeline bar */}
      <div className="w-full h-10 bg-void-black rounded-lg border border-void-border flex overflow-hidden">
        {projectShots.map((shot) => {
          const widthPct = (shot.duration / totalDuration) * 100;

          return (
            <motion.div
              key={shot.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="h-full border-r border-void-black/50 relative group cursor-pointer overflow-hidden"
              style={{
                width: `${widthPct}%`,
                backgroundColor: `${STATUS_COLORS[shot.status]}15`,
                borderBottom: `2px solid ${STATUS_COLORS[shot.status]}`,
              }}
              onClick={() => setActiveShot(shot.id)}
              title={`${shot.title} · ${shot.duration}s`}
            >
              <div className="absolute inset-0 bg-accent-blue/0 group-hover:bg-accent-blue/10 transition-colors" />
              {/* Thumbnail strip */}
              {shot.thumbnail && widthPct > 4 && (
                <img src={shot.thumbnail} className="absolute inset-0 w-full h-full object-cover opacity-20" alt="" />
              )}
              {widthPct > 6 && (
                <span className="absolute inset-0 flex items-center justify-center text-[9px] font-mono text-void-text-secondary truncate px-1">
                  {shot.title}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Scene grouping labels */}
      <div className="flex mt-1">
        {projectShots.map((shot) => {
          const widthPct = (shot.duration / totalDuration) * 100;
          return (
            <div key={shot.id} style={{ width: `${widthPct}%` }} className="text-center">
              {widthPct > 6 && (
                <span className="void-label text-[8px] truncate block">{shot.scene || `#${shot.order + 1}`}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
