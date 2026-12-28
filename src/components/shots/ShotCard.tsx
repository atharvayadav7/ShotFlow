import { useRef, useState, memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  GripVertical, Trash2, Copy, Upload, Play,
  Link2, MessageSquare, ChevronDown, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Shot, ShotType, CameraMovement, Lighting, ShotStatus, Priority } from '../../types';
import { STATUS_COLORS, PRIORITY_COLORS } from '../../types';
import { useProjectStore } from '../../store/projectStore';
import { playSound } from '../../utils/sound';
import { cn } from '../../utils/cn';
import { readMediaFiles, supportedMediaFiles } from '../../utils/media';
import { toast } from 'sonner';

const SHOT_TYPES: ShotType[] = [
  "Extreme Wide", "Wide", "Medium Wide", "Medium",
  "Medium Close-up", "Close-up", "Extreme Close-up",
  "Insert", "POV", "Over-the-Shoulder", "Two Shot",
  "Aerial", "Dutch Angle"
];

const CAMERA_MOVEMENTS: CameraMovement[] = [
  "Static", "Pan Left", "Pan Right", "Tilt Up", "Tilt Down",
  "Dolly In", "Dolly Out", "Truck Left", "Truck Right",
  "Pedestal Up", "Pedestal Down", "Zoom In", "Zoom Out",
  "Orbit", "Handheld", "Crane", "Drone", "Steadicam"
];

const LENSES: string[] = ["14mm", "24mm", "35mm", "50mm", "85mm", "135mm", "200mm"];

const LIGHTINGS: Lighting[] = [
  "Day", "Night", "Golden Hour", "Blue Hour",
  "Interior", "Studio", "Practical", "Mixed"
];

const STATUSES: ShotStatus[] = ["Idea", "In Progress", "Review", "Approved", "Final", "Rejected"];
const PRIORITIES: Priority[] = ["Low", "Medium", "High", "Critical"];

const getAspectClass = (ar: string) => {
  const map: Record<string, string> = {
    '16:9': 'aspect-video', '2.35:1': 'aspect-ratio-235-1', '2.39:1': 'aspect-ratio-239-1',
    '1.85:1': 'aspect-ratio-185-1', '1:1': 'aspect-square', '4:3': 'aspect-ratio-4-3', '9:16': 'aspect-ratio-9-16',
  };
  return map[ar] || 'aspect-video';
};

interface ShotCardProps {
  shot: Shot;
  isSelected: boolean;
  onOpen: (id: string) => void;
  aspectRatio?: string;
}

export const ShotCard = memo(({ shot, isSelected, onOpen, aspectRatio = '16:9' }: ShotCardProps) => {
  const { updateShot, addMedia, deleteShot, duplicateShot } = useProjectStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: shot.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const addFiles = async (files: File[]) => {
    const mediaFiles = supportedMediaFiles(files);
    if (mediaFiles.length < files.length) {
      toast.error('Only images and videos can be added');
    }
    if (mediaFiles.length === 0) return;
    try {
      await addMedia(shot.id, await readMediaFiles(mediaFiles));
      playSound('upload');
    } catch (err) {
      console.error(err);
      toast.error('Could not read the file');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const files = Array.from(input.files ?? []);
    input.value = ''; // so that the same file can be chosen again
    await addFiles(files);
  };

  const handleFileDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    await addFiles(Array.from(e.dataTransfer.files));
  };

  const handleDelete = () => {
    playSound('delete');
    deleteShot(shot.id);
  };

  const handleDuplicate = () => {
    playSound('click');
    duplicateShot(shot.id);
  };

  const primaryMedia = shot.media.find((m) => m.data === shot.thumbnail) || shot.media[0];
  const imageCount = shot.media.filter((m) => m.type === 'image').length;
  const videoCount = shot.media.filter((m) => m.type === 'video').length;

  const removeMedia = (mediaId: string) => {
    const updated = shot.media.filter((m) => m.id !== mediaId);
    const newThumb = updated.length > 0 ? (updated[0].type === 'image' ? updated[0].data : null) : null;
    updateShot(shot.id, { media: updated, thumbnail: newThumb });
    playSound('delete');
  };

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      className={cn(
        'void-card flex flex-col group relative overflow-hidden',
        isDragging && 'opacity-40 z-50 ring-1 ring-accent-blue',
        isSelected && 'ring-1 ring-accent-blue'
      )}
    >
      {/* Drag Handle + Status */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-void-border bg-void-surface/50">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-0.5 hover:bg-void-elevated rounded"
          title="Drag to reorder"
        >
          <GripVertical size={12} className="text-void-text-muted" />
        </div>

        {/* Status dropdown */}
        <select
          value={shot.status}
          onChange={(e) => { updateShot(shot.id, { status: e.target.value as ShotStatus }); playSound('click'); }}
          className="void-badge cursor-pointer outline-none border-none text-[10px]"
          style={{ backgroundColor: `${STATUS_COLORS[shot.status]}20`, color: STATUS_COLORS[shot.status] }}
          title="Shot status"
        >
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        {/* Scene input */}
        <input
          value={shot.scene}
          onChange={(e) => updateShot(shot.id, { scene: e.target.value })}
          className="void-label text-[9px] bg-transparent outline-none w-10 text-center"
          placeholder="Sc."
          title="Scene number"
        />

        {/* Priority dropdown */}
        <select
          value={shot.priority}
          onChange={(e) => { updateShot(shot.id, { priority: e.target.value as Priority }); playSound('click'); }}
          className="ml-auto w-3 h-3 rounded-full cursor-pointer appearance-none outline-none border-none"
          style={{ backgroundColor: PRIORITY_COLORS[shot.priority] }}
          title={`Priority: ${shot.priority}`}
        >
          {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>

        {/* Hover actions */}
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={handleDuplicate} className="p-1 hover:bg-void-elevated rounded text-void-text-muted hover:text-void-text transition-colors" title="Duplicate (⌘D)">
            <Copy size={11} />
          </button>
          <button onClick={handleDelete} className="p-1 hover:bg-void-elevated rounded text-void-text-muted hover:text-accent-red transition-colors" title="Delete">
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {/* Thumbnail area */}
      <div
        className={`relative w-full ${getAspectClass(aspectRatio)} bg-void-elevated overflow-hidden cursor-pointer group/thumb`}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes('Files')) return;
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setIsDragOver(false);
          }
        }}
        onDrop={handleFileDrop}
        onClick={() => onOpen(shot.id)}
      >
        {shot.thumbnail || primaryMedia ? (
          primaryMedia?.type === 'video' ? (
            <div className="w-full h-full flex items-center justify-center bg-void-elevated relative">
              {primaryMedia.thumbnail ? (
                <img src={primaryMedia.thumbnail} alt="" className="w-full h-full object-cover" />
              ) : (
                <video src={primaryMedia.data} className="w-full h-full object-cover" muted preload="metadata" />
              )}
              <div className="absolute bottom-2 left-2 void-badge bg-black/60 text-white">
                <Play size={8} className="mr-1" /> Video
              </div>
            </div>
          ) : (
            <img
              src={shot.thumbnail || primaryMedia?.data}
              alt={shot.title}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          )
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center text-void-text-muted cursor-pointer"
            onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
          >
            <Upload size={20} className="mb-1.5 opacity-40" />
            <span className="text-[10px] font-mono opacity-40">Drop or click</span>
          </div>
        )}

        {/* Upload overlay on hover */}
        <div
          className={`absolute inset-0 bg-black/50 ${isDragOver ? 'opacity-100' : 'opacity-0 group-hover/thumb:opacity-100'} transition-opacity flex items-center justify-center backdrop-blur-sm cursor-pointer`}
          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
        >
          <Upload size={18} className="text-white" />
          {isDragOver && <span className="ml-2 text-xs text-white">Drop to add media</span>}
        </div>

        <input
          type="file"
          ref={fileInputRef}
          accept="image/*,video/*"
          className="hidden"
          onChange={handleFileUpload}
          multiple
        />

        {/* Media count badge */}
        {shot.media.length > 0 && (
          <div className="absolute top-2 right-2 void-badge bg-black/60 text-white text-[9px]">
            {imageCount > 0 && `${imageCount} img`}
            {imageCount > 0 && videoCount > 0 && ' · '}
            {videoCount > 0 && `${videoCount} vid`}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-3 flex flex-col gap-2">
        {/* Title + Duration */}
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={shot.title}
            onChange={(e) => updateShot(shot.id, { title: e.target.value })}
            className="text-sm font-medium bg-transparent outline-none text-void-text flex-1 min-w-0 truncate"
            placeholder="Shot title"
          />
          <input
            type="number"
            value={shot.duration}
            onChange={(e) => {
              const dur = Math.max(0.5, Number(e.target.value));
              updateShot(shot.id, { duration: dur });
            }}
            className="void-timecode text-[11px] w-12 text-right bg-transparent outline-none"
            min={0.5}
            step={0.5}
            title="Duration (seconds)"
          />
          <span className="void-timecode text-[10px] text-void-text-muted">s</span>
        </div>

        {/* Shot Type + Camera Movement + Lens — ALL editable dropdowns */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <select
            value={shot.shotType}
            onChange={(e) => { updateShot(shot.id, { shotType: e.target.value as ShotType }); playSound('click'); }}
            className="void-badge bg-void-elevated text-void-text-secondary text-[9px] cursor-pointer outline-none border-none appearance-none pr-3"
            title="Shot Type"
          >
            {SHOT_TYPES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>

          <select
            value={shot.cameraMovement}
            onChange={(e) => { updateShot(shot.id, { cameraMovement: e.target.value as CameraMovement }); playSound('click'); }}
            className="void-badge bg-void-elevated text-void-text-secondary text-[9px] cursor-pointer outline-none border-none appearance-none pr-3"
            title="Camera Movement"
          >
            {CAMERA_MOVEMENTS.map((cm) => <option key={cm} value={cm}>{cm}</option>)}
          </select>

          <select
            value={shot.lens}
            onChange={(e) => { updateShot(shot.id, { lens: e.target.value }); playSound('click'); }}
            className="void-badge bg-void-elevated text-void-text-secondary text-[9px] cursor-pointer outline-none border-none appearance-none pr-3"
            title="Lens"
          >
            {LENSES.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>

        {/* Expand/Collapse toggle */}
        <button
          onClick={() => { setIsExpanded(!isExpanded); playSound('click'); }}
          className="flex items-center gap-1 text-[10px] text-void-text-muted hover:text-void-text-secondary transition-colors"
        >
          <ChevronDown size={10} className={cn("transition-transform", isExpanded && "rotate-180")} />
          {isExpanded ? 'Less' : 'More details'}
        </button>

        {/* Expanded metadata */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="space-y-2 pt-1">
                {/* Lighting + Aperture */}
                <div className="flex gap-1.5">
                  <select
                    value={shot.lighting}
                    onChange={(e) => updateShot(shot.id, { lighting: e.target.value as Lighting })}
                    className="void-input text-[10px] py-1 px-2 flex-1"
                    title="Lighting"
                  >
                    {LIGHTINGS.map((l) => <option key={l} value={l}>{l}</option>)}
                  </select>
                  <input
                    value={shot.aperture}
                    onChange={(e) => updateShot(shot.id, { aperture: e.target.value })}
                    className="void-input text-[10px] py-1 px-2 w-16"
                    placeholder="f/2.8"
                    title="Aperture"
                  />
                </div>

                {/* Color tone */}
                <input
                  value={shot.colorTone}
                  onChange={(e) => updateShot(shot.id, { colorTone: e.target.value })}
                  className="void-input text-[10px] py-1 px-2 w-full"
                  placeholder="Color tone (Warm, Cool, etc)"
                  title="Color Tone"
                />

                {/* Notes */}
                <textarea
                  value={shot.notes.replace(/<[^>]*>/g, '')}
                  onChange={(e) => updateShot(shot.id, { notes: e.target.value })}
                  className="void-input text-[10px] py-1 px-2 w-full resize-none"
                  rows={2}
                  placeholder="Notes..."
                  title="Notes"
                />

                {/* Dialogue */}
                <textarea
                  value={shot.dialogue}
                  onChange={(e) => updateShot(shot.id, { dialogue: e.target.value })}
                  className="void-input text-[10px] py-1 px-2 w-full resize-none"
                  rows={2}
                  placeholder="Dialogue..."
                  title="Dialogue"
                />

                {/* Sound Design */}
                <input
                  value={shot.soundDesign}
                  onChange={(e) => updateShot(shot.id, { soundDesign: e.target.value })}
                  className="void-input text-[10px] py-1 px-2 w-full"
                  placeholder="Sound design notes..."
                  title="Sound Design"
                />

                {/* VFX */}
                <input
                  value={shot.vfxNotes}
                  onChange={(e) => updateShot(shot.id, { vfxNotes: e.target.value })}
                  className="void-input text-[10px] py-1 px-2 w-full"
                  placeholder="VFX notes..."
                  title="VFX Notes"
                />

                {/* Tags */}
                <input
                  value={shot.tags.join(', ')}
                  onChange={(e) => updateShot(shot.id, { tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })}
                  className="void-input text-[10px] py-1 px-2 w-full"
                  placeholder="Tags (comma-separated)"
                  title="Tags"
                />

                {/* Media gallery */}
                {shot.media.length > 1 && (
                  <div className="grid grid-cols-3 gap-1">
                    {shot.media.map((m) => (
                      <div key={m.id} className="relative aspect-video bg-void-elevated rounded overflow-hidden group/media">
                        {m.type === 'image' ? (
                          <img src={m.data} alt={m.name} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Play size={12} className="text-void-text-muted" />
                          </div>
                        )}
                        <button
                          onClick={() => removeMedia(m.id)}
                          className="absolute top-0.5 right-0.5 p-0.5 bg-black/60 rounded opacity-0 group-hover/media:opacity-100 transition-opacity"
                          title="Remove"
                        >
                          <X size={8} className="text-white" />
                        </button>
                        {shot.thumbnail !== m.data && m.type === 'image' && (
                          <button
                            onClick={() => updateShot(shot.id, { thumbnail: m.data })}
                            className="absolute bottom-0.5 left-0.5 text-[7px] text-white bg-black/60 px-1 rounded opacity-0 group-hover/media:opacity-100 transition-opacity"
                          >
                            Set Primary
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tags preview */}
        {!isExpanded && shot.tags.length > 0 && (
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {shot.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="void-badge bg-accent-blue/10 text-accent-blue text-[9px]">
                {tag}
              </span>
            ))}
            {shot.tags.length > 3 && (
              <span className="void-label text-[9px]">+{shot.tags.length - 3}</span>
            )}
          </div>
        )}

        {/* Notes preview */}
        {!isExpanded && shot.notes && (
          <p className="text-[11px] text-void-text-muted line-clamp-2 leading-relaxed">
            {shot.notes.replace(/<[^>]*>/g, '').substring(0, 80)}
          </p>
        )}

        {/* Footer indicators */}
        <div className="flex items-center gap-3 pt-2 border-t border-void-border text-void-text-muted">
          {shot.comments.length > 0 && (
            <span className="flex items-center gap-1 text-[10px]">
              <MessageSquare size={10} /> {shot.comments.length}
            </span>
          )}
          {shot.linkedShots.length > 0 && (
            <span className="flex items-center gap-1 text-[10px]">
              <Link2 size={10} /> {shot.linkedShots.length}
            </span>
          )}
          <span className="void-label text-[9px] ml-auto">
            #{shot.order + 1}
          </span>
        </div>
      </div>
    </motion.div>
  );
});

ShotCard.displayName = 'ShotCard';
