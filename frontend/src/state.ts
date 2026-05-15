import type { AppState, AreaPin, AppMode, TableMode, UserView, OcrExtractedPin } from './types';
import { createInitialZones, createInitialPins, createAreaPin, getNextAreaNumber } from './data';

const initialPins = createInitialPins();

export const state: AppState = {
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
  showPdfMap: false,
  ocrProcessing: false,
  ocrProgress: 0,
  ocrStatus: '',
  ocrModalOpen: false,
  ocrResult: null,
  ocrPreviewImage: null,
};

type Listener = () => void;
const listeners: Listener[] = [];

export function subscribe(fn: Listener): void {
  listeners.push(fn);
}

function notify(): void {
  listeners.forEach(fn => fn());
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
  notify();
}

export function setOcrProcessing(active: boolean, progress = 0, status = ''): void {
  state.ocrProcessing = active;
  state.ocrProgress = progress;
  state.ocrStatus = status;
  notify();
}

export function togglePdfMap(): void {
  state.showPdfMap = !state.showPdfMap;
  notify();
}

import { getTeam } from './data';
export function updateTeamName(id: string, name: string): void {
  const t = getTeam(id);
  if (t) {
    t.name = name;
    notify();
  }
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

export function applyOcrToNewPin(x = 270, y = 140): AreaPin | null {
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
