import { useRef } from 'react';
import { motion } from 'framer-motion';
import { Trash2, Copy, Upload, Play } from 'lucide-react';
import type { Shot, ShotStatus, ShotType, CameraMovement } from '../../types';
import { STATUS_COLORS } from '../../types';
import { useProjectStore } from '../../store/projectStore';
import { playSound } from '../../utils/sound';
import { readMediaFiles } from '../../utils/media';
import { toast } from 'sonner';
import { DurationInput } from './DurationInput';

const STATUSES: ShotStatus[] = ["Idea", "In Progress", "Review", "Approved", "Final", "Rejected"];
const SHOT_TYPES: ShotType[] = ["Extreme Wide", "Wide", "Medium Wide", "Medium", "Medium Close-up", "Close-up", "Extreme Close-up", "Insert", "POV", "Over-the-Shoulder", "Two Shot", "Aerial", "Dutch Angle"];
const CAMERA_MOVEMENTS: CameraMovement[] = ["Static", "Pan Left", "Pan Right", "Tilt Up", "Tilt Down", "Dolly In", "Dolly Out", "Truck Left", "Truck Right", "Pedestal Up", "Pedestal Down", "Zoom In", "Zoom Out", "Orbit", "Handheld", "Crane", "Drone", "Steadicam"];
const LENSES = ["14mm", "24mm", "35mm", "50mm", "85mm", "135mm", "200mm"];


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

export const ListView = ({ shots, aspectRatio }: Props) => {
  const { updateShot, deleteShot, duplicateShot } = useProjectStore();

  return (
    <div className="flex flex-col gap-1 p-4">
      {/* Header row */}
      <div className="grid grid-cols-[50px_80px_1fr_120px_120px_100px_80px_80px_50px] gap-2 px-3 py-2 text-void-text-muted">
        <span className="void-label text-[9px]">#</span>
        <span className="void-label text-[9px]">Thumb</span>
        <span className="void-label text-[9px]">Title</span>
        <span className="void-label text-[9px]">Shot Type</span>
        <span className="void-label text-[9px]">Movement</span>
        <span className="void-label text-[9px]">Lens</span>
        <span className="void-label text-[9px]">Status</span>
        <span className="void-label text-[9px]">Duration</span>
        <span></span>
      </div>

      {shots.map((shot, i) => (
        <ShotRow key={shot.id} shot={shot} index={i} aspectRatio={aspectRatio}
          onUpdate={updateShot} onDelete={deleteShot} onDuplicate={duplicateShot} />
      ))}
    </div>
  );
};

const ShotRow = ({ shot, index, aspectRatio, onUpdate, onDelete, onDuplicate }: {
  shot: Shot; index: number; aspectRatio: string;
  onUpdate: (id: string, data: Partial<Shot>) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const addMedia = useProjectStore((s) => s.addMedia);
  const primaryMedia = shot.media.find((m) => m.data === shot.thumbnail) || shot.media[0];

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const files = Array.from(input.files ?? []);
    input.value = ''; // so that the same file can be chosen again
    if (files.length === 0) return;
    try {
      await addMedia(shot.id, await readMediaFiles(files));
      playSound('upload');
    } catch (err) {
      console.error(err);
      toast.error('Could not read the file');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.02 }}
      className="grid grid-cols-[50px_80px_1fr_120px_120px_100px_80px_80px_50px] gap-2 items-center px-3 py-2 rounded-lg border border-void-border hover:bg-void-hover hover:border-void-border-hover transition-all group"
    >
      {/* # */}
      <span className="void-label text-[10px] text-center">{index + 1}</span>

      {/* Thumbnail */}
      <div
        className={`${getAspectClass(aspectRatio)} bg-void-elevated rounded overflow-hidden cursor-pointer relative group/thumb`}
        onClick={() => fileRef.current?.click()}
      >
        {primaryMedia ? (
          primaryMedia.type === 'video' ? (
            <div className="w-full h-full flex items-center justify-center"><Play size={12} className="text-void-text-muted" /></div>
          ) : (
            <img src={primaryMedia.data || shot.thumbnail || ''} alt="" className="w-full h-full object-cover" loading="lazy" />
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Upload size={10} className="text-void-text-muted" /></div>
        )}
        <input type="file" ref={fileRef} accept="image/*,video/*" className="hidden" onChange={handleUpload} />
      </div>

      {/* Title */}
      <input value={shot.title} onChange={(e) => onUpdate(shot.id, { title: e.target.value })}
        className="bg-transparent text-sm outline-none text-void-text truncate" placeholder="Title" />

      {/* Shot Type */}
      <select value={shot.shotType} onChange={(e) => { onUpdate(shot.id, { shotType: e.target.value as ShotType }); playSound('click'); }}
        className="void-badge bg-void-elevated text-[9px] outline-none border-none cursor-pointer">
        {SHOT_TYPES.map((st) => <option key={st} value={st}>{st}</option>)}
      </select>

      {/* Movement */}
      <select value={shot.cameraMovement} onChange={(e) => { onUpdate(shot.id, { cameraMovement: e.target.value as CameraMovement }); playSound('click'); }}
        className="void-badge bg-void-elevated text-[9px] outline-none border-none cursor-pointer">
        {CAMERA_MOVEMENTS.map((cm) => <option key={cm} value={cm}>{cm}</option>)}
      </select>

      {/* Lens */}
      <select value={shot.lens} onChange={(e) => { onUpdate(shot.id, { lens: e.target.value }); playSound('click'); }}
        className="void-badge bg-void-elevated text-[9px] outline-none border-none cursor-pointer">
        {LENSES.map((l) => <option key={l} value={l}>{l}</option>)}
      </select>

      {/* Status */}
      <select value={shot.status} onChange={(e) => { onUpdate(shot.id, { status: e.target.value as ShotStatus }); playSound('click'); }}
        className="void-badge text-[9px] outline-none border-none cursor-pointer"
        style={{ backgroundColor: `${STATUS_COLORS[shot.status]}20`, color: STATUS_COLORS[shot.status] }}>
        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>

      {/* Duration */}
      <DurationInput value={shot.duration}
        onCommit={(duration) => onUpdate(shot.id, { duration })}
        className="void-timecode text-[10px] bg-transparent outline-none w-full text-center" />

      {/* Actions */}
      <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={() => { onDuplicate(shot.id); playSound('click'); }} className="p-1 hover:bg-void-elevated rounded text-void-text-muted hover:text-void-text" title="Duplicate"><Copy size={11} /></button>
        <button onClick={() => { onDelete(shot.id); playSound('delete'); }} className="p-1 hover:bg-void-elevated rounded text-void-text-muted hover:text-accent-red" title="Delete"><Trash2 size={11} /></button>
      </div>
    </motion.div>
  );
};
