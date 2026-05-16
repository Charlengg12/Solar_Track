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
  w?: number; // width (relative)
  h?: number; // height (relative)
  area: number;
  teamName: string;
  teamLeader: string;
  members: string[];
  totalTables: number;
  tablesL: number;
  tablesS: number;
}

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
  x?: number; // relative x (0-1)
  y?: number; // relative y (0-1)
  w?: number; // relative width
  h?: number; // relative height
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
  zones: Record<string, Zone>;
  pins: AreaPin[];
  uploadedImageData: string | null;
  uploadedFileName: string | null;
  showPdfMap: boolean;
  ocrProcessing: boolean;
  ocrProgress: number;
  ocrStatus: string;
  ocrModalOpen: boolean;
  ocrResults: OcrExtractedPin[];
  ocrPreviewImage: string | null;
  suggestedBounds: [number, number, number, number] | null; // [minLat, minLng, maxLat, maxLng]
}
