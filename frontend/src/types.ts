export interface Team {
  id: string;
  name: string;
  color: string;
  bg: string;
  dot: string;
  leader?: string;
  members?: string[];
}

export interface Zone {
  id: string;
  team: string | null;
  status: ZoneStatus;
  output: number;
  efficiency: number;
  temp: number;
  lastCheck: string;
  notes: string;
  panels: number;
}

export type ZoneStatus = 'active' | 'assigned' | 'maintenance' | 'offline' | 'unassigned';

/** Interactive map pin — area deployment with team + table counts */
export interface AreaPin {
  id: string;
  x: number;
  y: number;
  area: number;
  teamName: string;
  teamLeader: string;
  members: string[];
  totalTables: number;
  tablesL: number;
  tablesS: number;
}

/** Blueprint map upload record — sidebar history log */
export interface BlueprintRecord {
  id: string;
  fileName: string;
  uploadedAt: string;
  dataUrl: string;
  pinCount: number;
}

export type SolarZone = Zone;

export type AppMode = 'admin' | 'user';
export type TableMode = 'summary' | 'detail';
export type UserView = 'map' | 'table';

/** Fields extracted from OCR (area deployment sheet). */
export interface OcrExtractedPin {
  rawText: string;
  confidence?: number;
  area?: number;
  teamName?: string;
  teamLeader?: string;
  members?: string[];
  totalTables?: number;
  tablesL?: number;
  tablesS?: number;
}

export interface AppState {
  mode: AppMode;
  tableMode: TableMode;
  userView: UserView;
  pinMode: boolean;
  selectMode: boolean;
  selectedZone: string | null;
  selectedPinId: string | null;
  adminLegendOpen: boolean;
  userLegendOpen: boolean;
  zones: Record<string, SolarZone>;
  pins: AreaPin[];
  uploadedImageData: string | null;
  uploadedFileName: string | null;
  ocrProcessing: boolean;
  ocrProgress: number;
  ocrStatus: string;
  ocrModalOpen: boolean;
  ocrResult: OcrExtractedPin | null;
  ocrPreviewImage: string | null;
  /** Blueprint map upload history */
  blueprintHistory: BlueprintRecord[];
  activeBlueprintId: string | null;
  historyPanelOpen: boolean;
}

export type AppAction =
  | { type: 'SET_APP_MODE'; payload: AppMode }
  | { type: 'SET_TABLE_MODE'; payload: TableMode }
  | { type: 'SET_USER_VIEW'; payload: UserView }
  | { type: 'TOGGLE_PIN_MODE' }
  | { type: 'TOGGLE_SELECT_MODE' }
  | { type: 'TOGGLE_ADMIN_LEGEND' }
  | { type: 'TOGGLE_USER_LEGEND' }
  | { type: 'SELECT_ZONE'; payload: string }
  | { type: 'SELECT_PIN'; payload: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'CLEAR_PIN_SELECTION' }
  | { type: 'ASSIGN_TEAM'; payload: { zoneId: string; teamId: string } }
  | { type: 'UNASSIGN_ZONE'; payload: string }
  | { type: 'ADD_PIN'; payload: { x: number; y: number } }
  | { type: 'UPDATE_PIN'; payload: { pinId: string; patch: Partial<Omit<AreaPin, 'id' | 'x' | 'y'>> } }
  | { type: 'DELETE_PIN'; payload: string }
  | { type: 'SET_UPLOADED_IMAGE'; payload: { data: string | null; fileName?: string | null } }
  | { type: 'UPLOAD_NEW_BLUEPRINT'; payload: { data: string; fileName: string } }
  | { type: 'SWITCH_ACTIVE_BLUEPRINT'; payload: string }
  | { type: 'SET_OCR_PROCESSING'; payload: { active: boolean; progress?: number; status?: string } }
  | { type: 'OPEN_OCR_MODAL'; payload: { result: OcrExtractedPin; previewImage: string | null } }
  | { type: 'CLOSE_OCR_MODAL' }
  | { type: 'UPDATE_OCR_RESULT'; payload: Partial<OcrExtractedPin> }
  | { type: 'APPLY_OCR_PIN'; payload?: { x: number; y: number } }
  | { type: 'SWITCH_MAP'; payload: string }
  | { type: 'TOGGLE_HISTORY_PANEL' };



