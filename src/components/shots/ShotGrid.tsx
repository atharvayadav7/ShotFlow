import { useCallback, useEffect, useState } from 'react';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor,
  useSensor, useSensors, DragOverlay, defaultDropAnimationSideEffects,
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  SortableContext, sortableKeyboardCoordinates, rectSortingStrategy,
} from '@dnd-kit/sortable';
import { Plus, Film } from 'lucide-react';
import { ShotCard } from './ShotCard';
import { ListView } from './ListView';
import { StoryboardView } from './StoryboardView';
import { useProjectStore } from '../../store/projectStore';
import { useUIStore } from '../../store/uiStore';
import { playSound } from '../../utils/sound';
import { highlightShotCard, scrollShotCardIntoView } from '../../utils/shotNavigation';
import type { Shot } from '../../types';

export const ShotGrid = () => {
  const { shots, addShot, reorderShots, projects } = useProjectStore();
  const {
    activeProjectId, activeShotId, activeShotRequest, selectedShotIds,
    setActiveShot, cardSize, viewMode,
  } = useUIStore();
  const [draggedShot, setDraggedShot] = useState<Shot | null>(null);

  const project = projects.find((p) => p.id === activeProjectId);
  const aspectRatio = project?.aspectRatio || '16:9';

  const projectShots = shots
    .filter((s) => s.projectId === activeProjectId)
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (!activeShotId) return;
    const card = document.getElementById(`shot-card-${activeShotId}`);
    if (!card) return;

    scrollShotCardIntoView(card);
    const clearHighlight = highlightShotCard(card);

    const timeoutId = window.setTimeout(clearHighlight, 1600);
    return () => {
      window.clearTimeout(timeoutId);
      clearHighlight();
    };
  }, [activeShotId, activeShotRequest]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const shot = projectShots.find((s) => s.id === event.active.id);
    if (shot) setDraggedShot(shot);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggedShot(null);
    if (!over || active.id === over.id || !activeProjectId) return;
    const oldIndex = projectShots.findIndex((s) => s.id === active.id);
    const newIndex = projectShots.findIndex((s) => s.id === over.id);
    playSound('whoosh');
    reorderShots(activeProjectId, oldIndex, newIndex);
  };

  const handleAddShot = useCallback(() => {
    if (!activeProjectId) return;
    playSound('shot_add');
    addShot(activeProjectId);
  }, [activeProjectId, addShot]);

  const gridCols = {
    sm: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
    md: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
    lg: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    xl: 'grid-cols-1 md:grid-cols-2',
  };

  if (!activeProjectId) return null;

  // Empty state
  if (projectShots.length === 0) {
    return (
      <div id="shot-board-container" className="flex-1 overflow-y-auto p-6">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-void-elevated flex items-center justify-center mb-6">
            <Film size={28} className="text-void-text-muted" />
          </div>
          <h2 className="text-lg font-medium text-void-text-secondary mb-2">No shots yet</h2>
          <p className="text-void-text-muted text-sm mb-6 max-w-xs">
            Start building your storyboard by adding your first shot.
          </p>
          <button onClick={handleAddShot} className="void-button void-button-primary text-sm">
            <Plus size={16} />
            Add First Shot
          </button>
        </div>
      </div>
    );
  }

  // LIST VIEW
  if (viewMode === 'list') {
    return (
      <div id="shot-board-container" className="flex-1 overflow-y-auto">
        <ListView shots={projectShots} aspectRatio={aspectRatio} />
        <div className="px-4 pb-4">
          <button onClick={handleAddShot} className="void-button text-xs w-full py-3">
            <Plus size={14} /> Add Shot
          </button>
        </div>
      </div>
    );
  }

  // STORYBOARD VIEW
  if (viewMode === 'storyboard') {
    return (
      <div id="shot-board-container" className="flex-1 overflow-y-auto overflow-x-auto">
        <StoryboardView shots={projectShots} aspectRatio={aspectRatio} />
        <div className="px-4 pb-4">
          <button onClick={handleAddShot} className="void-button text-xs">
            <Plus size={14} /> Add Shot
          </button>
        </div>
      </div>
    );
  }

  // TIMELINE VIEW (full-width timeline only)
  if (viewMode === 'timeline') {
    return (
      <div id="shot-board-container" className="flex-1 overflow-y-auto p-6">
        {/* Big timeline visualization */}
        <div className="space-y-2">
          {projectShots.map((shot, i) => {
            const primaryMedia = shot.media.find((m) => m.data === shot.thumbnail) || shot.media[0];
            return (
              <div
                key={shot.id}
                className="flex items-center gap-3 p-3 rounded-lg border border-void-border hover:bg-void-hover transition-all cursor-pointer group"
                onClick={() => setActiveShot(shot.id)}
              >
                {/* Number */}
                <span className="void-label text-[10px] w-6 text-center">{i + 1}</span>

                {/* Thumbnail */}
                <div className={`w-20 ${getAspectClass(aspectRatio)} bg-void-elevated rounded overflow-hidden flex-shrink-0`}>
                  {primaryMedia ? (
                    <img src={primaryMedia.data || shot.thumbnail || ''} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-void-text-muted">
                      <Film size={12} />
                    </div>
                  )}
                </div>

                {/* Title + Meta */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{shot.title}</p>
                  <p className="text-[10px] text-void-text-muted font-mono">
                    {shot.shotType} · {shot.lens} · {shot.cameraMovement}
                  </p>
                </div>

                {/* Duration bar */}
                <div className="w-32 flex items-center gap-2">
                  <div className="flex-1 h-2 bg-void-elevated rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, (shot.duration / 10) * 100)}%`,
                        backgroundColor: STATUS_COLORS[shot.status],
                      }}
                    />
                  </div>
                  <span className="void-timecode text-[10px] w-8 text-right">{shot.duration}s</span>
                </div>

                {/* Status */}
                <span
                  className="void-badge text-[8px]"
                  style={{ backgroundColor: `${STATUS_COLORS[shot.status]}20`, color: STATUS_COLORS[shot.status] }}
                >
                  {shot.status}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-4">
          <button onClick={handleAddShot} className="void-button text-xs w-full py-3">
            <Plus size={14} /> Add Shot
          </button>
        </div>
      </div>
    );
  }

  // GRID VIEW (default)
  return (
    <div id="shot-board-container" className="flex-1 overflow-y-auto p-6">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={projectShots.map((s) => s.id)} strategy={rectSortingStrategy}>
          <div className={`grid ${gridCols[cardSize]} gap-4`}>
            {projectShots.map((shot) => (
              <ShotCard
                key={shot.id}
                shot={shot}
                isSelected={selectedShotIds.includes(shot.id)}
                onOpen={setActiveShot}
                aspectRatio={aspectRatio}
              />
            ))}

            {/* Add Shot Button */}
            <button
              onClick={handleAddShot}
              className="void-card flex flex-col items-center justify-center min-h-[240px] text-void-text-muted hover:text-void-text-secondary hover:border-void-border-hover transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-void-elevated flex items-center justify-center mb-3 group-hover:bg-void-hover transition-colors">
                <Plus size={20} />
              </div>
              <span className="text-xs font-mono uppercase tracking-wider">Add Shot</span>
            </button>
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={{ sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: '0.4' } } }) }}>
          {draggedShot ? (
            <ShotCard
              shot={draggedShot}
              isSelected={false}
              onOpen={() => {}}
              aspectRatio={aspectRatio}
            />
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
};

// Helper for timeline view
import { STATUS_COLORS } from '../../types';

const getAspectClass = (ar: string) => {
  const map: Record<string, string> = {
    '16:9': 'aspect-video', '2.35:1': 'aspect-ratio-235-1', '2.39:1': 'aspect-ratio-239-1',
    '1.85:1': 'aspect-ratio-185-1', '1:1': 'aspect-square', '4:3': 'aspect-ratio-4-3', '9:16': 'aspect-ratio-9-16',
  };
  return map[ar] || 'aspect-video';
};
