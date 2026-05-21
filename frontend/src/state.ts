import type { AppState, AreaPin, AppMode, TableMode, UserView, OcrExtractedPin, AppAction, BlueprintRecord } from './types';
import { createInitialZones, createInitialPins, createAreaPin, getNextAreaNumber } from './data';

const initialPins = createInitialPins();
if (initialPins[0]) {
  initialPins[0].x = 50;
  initialPins[0].y = 50.91;
}

/** Seed history with demo records so the sidebar is never empty on first boot */
const seedHistory: BlueprintRecord[] = [
  {
    id: 'bp-seed-1',
    fileName: 'Main Site Plan.pdf',
    uploadedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
    dataUrl: '',
    pinCount: 1,
  },
  {
    id: 'bp-seed-2',
    fileName: 'Phase 2 Grid Overlay.png',
    uploadedAt: new Date(Date.now() - 86400000).toISOString(),
    dataUrl: '',
    pinCount: 0,
  },
];

// Load initial state with hydration from localStorage
export const state: AppState = loadInitialState();

type Listener = () => void;
const listeners: Listener[] = [];

export function subscribe(fn: Listener): void {
  listeners.push(fn);
}

function notify(): void {
  // Sync to localStorage as part of the broadcast loop
  saveStateToLocalStorage();
  listeners.forEach(fn => fn());
}

export function dispatch(action: AppAction): void {
  switch (action.type) {
    case 'SET_APP_MODE':
      setAppMode(action.payload);
      break;
    case 'SET_TABLE_MODE':
      setTableMode(action.payload);
      break;
    case 'SET_USER_VIEW':
      setUserView(action.payload);
      break;
    case 'TOGGLE_PIN_MODE':
      togglePinMode();
      break;
    case 'TOGGLE_SELECT_MODE':
      toggleSelectMode();
      break;
    case 'TOGGLE_ADMIN_LEGEND':
      toggleAdminLegend();
      break;
    case 'TOGGLE_USER_LEGEND':
      toggleUserLegend();
      break;
    case 'SELECT_ZONE':
      selectZone(action.payload);
      break;
    case 'SELECT_PIN':
      selectPin(action.payload);
      break;
    case 'CLEAR_SELECTION':
      clearSelection();
      break;
    case 'CLEAR_PIN_SELECTION':
      clearPinSelection();
      break;
    case 'ASSIGN_TEAM':
      assignTeam(action.payload.zoneId, action.payload.teamId);
      break;
    case 'UNASSIGN_ZONE':
      unassignZone(action.payload);
      break;
    case 'ADD_PIN':
      addAreaPin(action.payload.x, action.payload.y);
      break;
    case 'UPDATE_PIN':
      updatePin(action.payload.pinId, action.payload.patch);
      break;
    case 'DELETE_PIN':
      deletePin(action.payload);
      break;
    case 'SET_UPLOADED_IMAGE':
      setUploadedImage(action.payload.data, action.payload.fileName);
      break;
    case 'UPLOAD_NEW_BLUEPRINT':
      setUploadedImage(action.payload.data, action.payload.fileName);
      break;
    case 'SWITCH_ACTIVE_BLUEPRINT':
      switchMap(action.payload);
      break;
    case 'SWITCH_MAP':
      switchMap(action.payload);
      break;
    case 'SET_OCR_PROCESSING':
      setOcrProcessing(action.payload.active, action.payload.progress, action.payload.status);
      break;
    case 'OPEN_OCR_MODAL':
      openOcrModal(action.payload.result, action.payload.previewImage);
      break;
    case 'CLOSE_OCR_MODAL':
      closeOcrModal();
      break;
    case 'UPDATE_OCR_RESULT':
      updateOcrResult(action.payload);
      break;
    case 'APPLY_OCR_PIN':
      applyOcrToNewPin(action.payload?.x, action.payload?.y);
      break;
    case 'TOGGLE_HISTORY_PANEL':
      toggleHistoryPanel();
      break;
  }
}

export function assignTeam(zoneId: string, teamId: string): void {
  const zone = state.zones[zoneId];
  if (!zone) return;
  zone.team = teamId;
  if (zone.status === 'unassigned') zone.status = 'assigned';
  state.selectedZone = null;
  notify();
}

export function unassignZone(zoneId: string): void {
  const zone = state.zones[zoneId];
  if (!zone) return;
  zone.team = null;
  zone.status = 'unassigned';
  state.selectedZone = null;
  notify();
}

export function addAreaPin(x: number, y: number): AreaPin {
  const area = getNextAreaNumber(state.pins);
  const pin = createAreaPin(area, x, y);
  state.pins.push(pin);
  state.selectedPinId = pin.id;
  state.selectedZone = null;
  notify();
  return pin;
}

export function selectPin(pinId: string): void {
  state.selectedPinId = pinId;
  state.selectedZone = null;
  notify();
}

export function clearPinSelection(): void {
  state.selectedPinId = null;
  notify();
}

export function updatePin(pinId: string, patch: Partial<Omit<AreaPin, 'id' | 'x' | 'y'>>): void {
  const pin = state.pins.find(p => p.id === pinId);
  if (!pin) return;
  Object.assign(pin, patch);
  notify();
}

export function deletePin(pinId: string): void {
  state.pins = state.pins.filter(p => p.id !== pinId);
  if (state.selectedPinId === pinId) state.selectedPinId = null;
  notify();
}

export function getSelectedPin(): AreaPin | null {
  return state.pins.find(p => p.id === state.selectedPinId) ?? null;
}

export function setAppMode(mode: AppMode): void {
  state.mode = mode;
  notify();
}

export function setTableMode(mode: TableMode): void {
  state.tableMode = mode;
  notify();
}

export function setUserView(view: UserView): void {
  state.userView = view;
  notify();
}

export function togglePinMode(): void {
  if (state.selectMode) state.selectMode = false;
  state.pinMode = !state.pinMode;
  if (!state.pinMode) clearPinSelection();
  notify();
}

export function toggleSelectMode(): void {
  if (state.pinMode) state.pinMode = false;
  state.selectMode = !state.selectMode;
  notify();
}

export function selectZone(zoneId: string): void {
  state.selectedZone = zoneId;
  state.selectedPinId = null;
  notify();
}

export function clearSelection(): void {
  state.selectedZone = null;
  notify();
}

export function toggleAdminLegend(): void {
  state.adminLegendOpen = !state.adminLegendOpen;
  notify();
}

export function toggleUserLegend(): void {
  state.userLegendOpen = !state.userLegendOpen;
  notify();
}

export function setUploadedImage(data: string | null, fileName?: string | null): void {
  state.uploadedImageData = data;
  state.uploadedFileName = fileName ?? null;

  // Auto-record into blueprint history when a real image is set
  if (data && fileName) {
    const record: BlueprintRecord = {
      id: `bp-${Date.now()}`,
      fileName,
      uploadedAt: new Date().toISOString(),
      dataUrl: data,
      pinCount: state.pins.length,
    };
    state.blueprintHistory.unshift(record);
    state.activeBlueprintId = record.id;
  }
  notify();
}

export function switchMap(blueprintId: string): void {
  const record = state.blueprintHistory.find(r => r.id === blueprintId);
  if (!record) return;
  state.activeBlueprintId = blueprintId;
  // Swap the image overlay
  state.uploadedImageData = record.dataUrl || null;
  state.uploadedFileName = record.fileName;
  notify();
}

export function toggleHistoryPanel(): void {
  state.historyPanelOpen = !state.historyPanelOpen;
  notify();
}

export function setOcrProcessing(active: boolean, progress = 0, status = ''): void {
  state.ocrProcessing = active;
  state.ocrProgress = progress;
  state.ocrStatus = status;
  notify();
}

export function openOcrModal(result: OcrExtractedPin, previewImage: string | null): void {
  state.ocrResult = result;
  state.ocrPreviewImage = previewImage;
  state.ocrModalOpen = true;
  state.ocrProcessing = false;
  notify();
}

export function closeOcrModal(): void {
  state.ocrModalOpen = false;
  state.ocrResult = null;
  state.ocrPreviewImage = null;
  notify();
}

export function applyOcrToNewPin(x = 50, y = 50.91): AreaPin | null {
  const r = state.ocrResult;
  if (!r) return null;
  const area = r.area ?? getNextAreaNumber(state.pins);
  const pin: AreaPin = {
    id: `area-${area}-${Date.now()}`,
    x,
    y,
    area,
    teamName: r.teamName ?? 'ALPHA',
    teamLeader: r.teamLeader ?? '',
    members: r.members?.length ? r.members : [],
    totalTables: r.totalTables ?? 0,
    tablesL: r.tablesL ?? 0,
    tablesS: r.tablesS ?? 0,
  };
  state.pins.push(pin);
  state.selectedPinId = pin.id;
  state.ocrModalOpen = false;
  state.ocrResult = null;
  notify();
  return pin;
}

export function updateOcrResult(patch: Partial<OcrExtractedPin>): void {
  if (!state.ocrResult) return;
  state.ocrResult = { ...state.ocrResult, ...patch };
  notify();
}

// ----------------------------------------------------
// LocalStorage Persistence Helpers
// ----------------------------------------------------

function loadInitialState(): AppState {
  const defaultState: AppState = {
    mode: 'admin',
    tableMode: 'summary',
    userView: 'map',
    pinMode: false,
    selectMode: false,
    selectedZone: null,
    selectedPinId: initialPins[0]?.id ?? null,
    adminLegendOpen: false,
    userLegendOpen: false,
    zones: createInitialZones(),
    pins: initialPins,
    uploadedImageData: null,
    uploadedFileName: null,
    ocrProcessing: false,
    ocrProgress: 0,
    ocrStatus: '',
    ocrModalOpen: false,
    ocrResult: null,
    ocrPreviewImage: null,
    blueprintHistory: seedHistory,
    activeBlueprintId: seedHistory[0]?.id ?? null,
    historyPanelOpen: false,
  };

  try {
    const saved = localStorage.getItem('solartrack_state');
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...defaultState,
        ...parsed,
        pins: parsed.pins || defaultState.pins,
        zones: parsed.zones || defaultState.zones,
        blueprintHistory: parsed.blueprintHistory || defaultState.blueprintHistory,
      };
    }
  } catch (e) {
    console.error('Failed to load state from localStorage', e);
  }
  return defaultState;
}

function saveStateToLocalStorage(): void {
  try {
    // Strip heavy base64 dataUrl from older historical blueprints to protect 5MB quota
    const historyToSave = state.blueprintHistory.map(item => {
      if (item.id === state.activeBlueprintId) {
        return item;
      }
      return { ...item, dataUrl: '' }; // Drop payload
    });

    const stateToSave = {
      mode: state.mode,
      tableMode: state.tableMode,
      userView: state.userView,
      zones: state.zones,
      pins: state.pins,
      activeBlueprintId: state.activeBlueprintId,
      blueprintHistory: historyToSave,
      uploadedImageData: state.uploadedImageData, // Keep the active map image
      uploadedFileName: state.uploadedFileName,
    };

    localStorage.setItem('solartrack_state', JSON.stringify(stateToSave));
  } catch (e) {
    console.error('Failed to save state to localStorage', e);
    // Quota fallback: try saving without active image dataUrl
    try {
      const fallbackState = {
        mode: state.mode,
        tableMode: state.tableMode,
        userView: state.userView,
        zones: state.zones,
        pins: state.pins,
        activeBlueprintId: state.activeBlueprintId,
        blueprintHistory: state.blueprintHistory.map(item => ({ ...item, dataUrl: '' })),
        uploadedImageData: null,
        uploadedFileName: null,
      };
      localStorage.setItem('solartrack_state', JSON.stringify(fallbackState));
    } catch (err) {
      console.error('Critical: localStorage save failed', err);
    }
  }
}
