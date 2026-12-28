import { motion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import type { Shot } from '../../types';
import { STATUS_COLORS } from '../../types';

interface Props {
  shots: Shot[];
  aspectRatio: string;
}

const getAspectClass = (ar: string) => {
  const map: Record<string, string> = {
    '16:9': 'aspect-video', '2.35:1': 'aspect-ratio-235-1', '2.39:1': 'aspect-ratio-239-1',
    '1.85:1': 'aspect-ratio-185-1', '1:1': 'aspect-square', '4:3': 'aspect-ratio-4-3', '9:16': 'aspect-ratio-9-16',
  };
  return map[ar] || 'aspect-video';
};

export const StoryboardView = ({ shots, aspectRatio }: Props) => {
  return (
    <div id="shot-board-container" className="flex gap-0 overflow-x-auto p-4 items-start">
      {shots.map((shot, i) => {
        const primaryMedia = shot.media.find((m) => m.data === shot.thumbnail) || shot.media[0];
        return (
          <div key={shot.id} className="flex items-center flex-shrink-0">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex flex-col w-64 flex-shrink-0 group"
            >
              {/* Shot number + title */}
              <div className="flex items-center justify-between px-2 py-1.5">
                <span className="void-label text-[9px]">#{i + 1}</span>
                <span
                  className="void-badge text-[8px]"
                  style={{ backgroundColor: `${STATUS_COLORS[shot.status]}20`, color: STATUS_COLORS[shot.status] }}
                >
                  {shot.status}
                </span>
              </div>

              {/* Frame */}
              <div className={`${getAspectClass(aspectRatio)} bg-void-elevated border border-void-border rounded-lg overflow-hidden relative`}>
                {primaryMedia?.type === 'video' ? (
                  <video src={primaryMedia.data} className="w-full h-full object-cover" muted preload="metadata" />
                ) : primaryMedia ? (
                  <img
                    src={primaryMedia.data || shot.thumbnail || ''}
                    alt={shot.title}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <span className="void-label text-[10px]">No media</span>
                  </div>
                )}

                {/* Duration overlay */}
                <div className="absolute bottom-1.5 right-1.5 void-badge bg-black/70 text-white text-[9px]">
                  {shot.duration}s
                </div>

                {/* Shot type overlay */}
                <div className="absolute top-1.5 left-1.5 void-badge bg-black/70 text-white text-[9px]">
                  {shot.shotType}
                </div>
              </div>

              {/* Info */}
              <div className="px-2 py-2 space-y-1">
                <p className="text-xs font-medium truncate">{shot.title}</p>
                <div className="flex items-center gap-2 text-void-text-muted">
                  <span className="void-label text-[8px]">{shot.lens}</span>
                  {shot.cameraMovement !== 'Static' && <span className="void-label text-[8px]">{shot.cameraMovement}</span>}
                </div>
                {shot.notes && (
                  <p className="text-[10px] text-void-text-muted line-clamp-2 leading-relaxed">
                    {shot.notes.replace(/<[^>]*>/g, '').substring(0, 60)}
                  </p>
                )}
              </div>
            </motion.div>

            {/* Arrow connector */}
            {i < shots.length - 1 && (
              <div className="flex items-center px-1 flex-shrink-0 self-center mt-[-30px]">
                <ChevronRight size={16} className="text-void-text-muted" />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
