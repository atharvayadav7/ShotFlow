// ─── ShotFlow Type System ──────────────────────────────────────────────────

export type ShotType =
  | "Extreme Wide" | "Wide" | "Medium Wide" | "Medium"
  | "Medium Close-up" | "Close-up" | "Extreme Close-up"
  | "Insert" | "POV" | "Over-the-Shoulder" | "Two Shot"
  | "Aerial" | "Dutch Angle";

export type CameraMovement =
  | "Static" | "Pan Left" | "Pan Right" | "Tilt Up" | "Tilt Down"
  | "Dolly In" | "Dolly Out" | "Truck Left" | "Truck Right"
  | "Pedestal Up" | "Pedestal Down" | "Zoom In" | "Zoom Out"
  | "Orbit" | "Handheld" | "Crane" | "Drone" | "Steadicam";

export type Lens = "14mm" | "24mm" | "35mm" | "50mm" | "85mm" | "135mm" | "200mm";

export type Lighting =
  | "Day" | "Night" | "Golden Hour" | "Blue Hour"
  | "Interior" | "Studio" | "Practical" | "Mixed";

export type ShotStatus = "Idea" | "In Progress" | "Review" | "Approved" | "Final" | "Rejected";
export type Priority = "Low" | "Medium" | "High" | "Critical";
export type AspectRatio = "16:9" | "2.35:1" | "2.39:1" | "1.85:1" | "1:1" | "4:3" | "9:16" | "Custom";
export type ColorProfile = "Rec.709" | "DCI-P3" | "sRGB" | "Rec.2020";
export type ViewMode = "grid" | "list" | "storyboard" | "timeline";

// ─── Media ──────────────────────────────────────────────────────────────────

export interface MediaMetadata {
  camera?: string;
  lens?: string;
  iso?: string;
  shutterSpeed?: string;
  aperture?: string;
  location?: string;
  notes?: string;
}

export interface Media {
  id: string;
  type: "image" | "video";
  name: string;
  size: number;
  data: string; // base64
  thumbnail: string; // base64 (extracted frame for video)
  url?: string;
  duration?: number;
  width: number;
  height: number;
  order: number;
  tags: string[];
  metadata: MediaMetadata;
}

// ─── Comment ────────────────────────────────────────────────────────────────

export interface Comment {
  id: string;
  author: string;
  text: string;
  type: "General" | "Approval Request" | "Change Request" | "Question";
  resolved: boolean;
  reactions: string[];
  createdAt: number;
}

// ─── Shot ───────────────────────────────────────────────────────────────────

export interface Shot {
  id: string;
  projectId: string;
  order: number;
  title: string;
  scene: string;
  duration: number; // seconds
  durationFrames: number; // auto-calculated
  shotType: ShotType;
  cameraMovement: CameraMovement;
  lens: Lens | string;
  focalLength: number;
  aperture: string;
  lighting: Lighting;
  colorTone: string;
  notes: string; // rich text (HTML)
  dialogue: string;
  soundDesign: string;
  vfxNotes: string;
  tags: string[];
  status: ShotStatus;
  priority: Priority;
  media: Media[];
  comments: Comment[];
  thumbnail: string | null; // base64
  color: string;
  linkedShots: string[];
  createdAt: number;
  updatedAt: number;
}

// ─── Version ────────────────────────────────────────────────────────────────

export interface Version {
  id: string;
  projectId: string;
  label: string;
  timestamp: number;
  snapshot: string; // JSON
  thumbnail: string;
  changesSummary: string;
}

// ─── Tag ────────────────────────────────────────────────────────────────────

export interface Tag {
  id: string;
  name: string;
  color: string;
}

// ─── Asset ──────────────────────────────────────────────────────────────────

export interface Asset {
  id: string;
  projectId: string;
  name: string;
  type: "image" | "video";
  data: string;
  thumbnail: string;
  tags: string[];
  usedIn: string[];
}

// ─── Project Settings ───────────────────────────────────────────────────────

export interface ProjectSettings {
  autoSaveInterval: number; // seconds
  defaultShotDuration: number; // seconds
  defaultFps: number;
}

// ─── Project ────────────────────────────────────────────────────────────────

export interface Project {
  id: string;
  title: string;
  client: string;
  director: string;
  fps: number;
  aspectRatio: AspectRatio;
  colorProfile: ColorProfile;
  createdAt: number;
  updatedAt: number;
  tags: Tag[];
  settings: ProjectSettings;
}

// ─── UI State ───────────────────────────────────────────────────────────────

export interface UIState {
  activeProjectId: string | null;
  viewMode: ViewMode;
  selectedShotIds: string[];
  activeShotId: string | null;
  activeShotRequest: number;
  isSidebarOpen: boolean;
  isTimelineOpen: boolean;
  isPresentationMode: boolean;
  searchQuery: string;
  filterTags: string[];
  filterStatus: ShotStatus | null;
  filterPriority: Priority | null;
}

// ─── Defaults ───────────────────────────────────────────────────────────────

export const DEFAULT_PROJECT_SETTINGS: ProjectSettings = {
  autoSaveInterval: 30,
  defaultShotDuration: 5,
  defaultFps: 24,
};

export const DEFAULT_SHOT: Omit<Shot, 'id' | 'projectId' | 'order' | 'createdAt' | 'updatedAt'> = {
  title: '',
  scene: '',
  duration: 5,
  durationFrames: 120,
  shotType: 'Medium',
  cameraMovement: 'Static',
  lens: '50mm',
  focalLength: 50,
  aperture: 'f/2.8',
  lighting: 'Day',
  colorTone: 'Neutral',
  notes: '',
  dialogue: '',
  soundDesign: '',
  vfxNotes: '',
  tags: [],
  status: 'Idea',
  priority: 'Medium',
  media: [],
  comments: [],
  thumbnail: null,
  color: '#3B82F6',
  linkedShots: [],
};

export const STATUS_COLORS: Record<ShotStatus, string> = {
  'Idea': '#888888',
  'In Progress': '#3B82F6',
  'Review': '#F59E0B',
  'Approved': '#22C55E',
  'Final': '#A855F7',
  'Rejected': '#EF4444',
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  'Low': '#444444',
  'Medium': '#3B82F6',
  'High': '#F59E0B',
  'Critical': '#EF4444',
};
