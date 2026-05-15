import 'leaflet/dist/leaflet.css';
import './style.css';
import { Capacitor } from '@capacitor/core';
import {
  state,
  subscribe,
  setAppMode,
  setTableMode,
  setUserView,
  togglePinMode,
  toggleSelectMode,
  selectZone,
  assignTeam,
  unassignZone,
  addAreaPin,
  selectPin,
  clearPinSelection,
  updatePin,
  deletePin,
  toggleAdminLegend,
  toggleUserLegend,
  setUploadedImage,
  setOcrProcessing,
  openOcrModal,
  closeOcrModal,
  applyOcrToNewPin,
  updateOcrResult,
  togglePdfMap,
  updateTeamName,
} from './state';
import { pickMapImageNative, isNativeApp } from './native';
import { renderAppShell, showToast, attachOcrModalListeners } from './ui';
import {
  renderAdminMap,
  renderUserMap,
} from './map';
import { renderAllTables } from './table';
import { getTeam } from './data';
import { fileToMapBackground } from './upload';
import { fileToOcrImageDataUrl, runOcrOnImage, parsePinFieldsFromOcr, mergeWithTemplate } from './ocr';
import type { AppMode, TableMode, UserView } from './types';

function render(): void {
  const app = document.getElementById('app');
  if (!app) return;
  app.innerHTML = renderAppShell();
  renderAdminMap();
  renderUserMap();
  renderAllTables();
  attachEvents();
}

function attachEvents(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.addEventListener('click', (e: Event) => {
    const target = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
    if (!target) return;

    const action = target.dataset.action;
    const value = target.dataset.value;

    switch (action) {
      case 'mode':
        setAppMode(value as AppMode);
        break;
      case 'table-mode':
        setTableMode(value as TableMode);
        break;
      case 'user-view':
        setUserView(value as UserView);
        break;
      case 'toggle-pin':
        togglePinMode();
        break;
      case 'toggle-select':
        toggleSelectMode();
        break;
      case 'toggle-admin-legend':
        toggleAdminLegend();
        break;
      case 'toggle-user-legend':
        toggleUserLegend();
        break;
      case 'toggle-pdf-map':
        togglePdfMap();
        break;
      case 'upload':
        triggerFileInput('file-input-map');
        break;
      case 'ocr-scan':
        triggerFileInput('file-input-ocr');
        break;
      case 'assign-team': {
        const zoneId = target.dataset.zone!;
        const teamId = target.dataset.team!;
        const team = getTeam(teamId);
        assignTeam(zoneId, teamId);
        showToast(`Zone ${zoneId} → ${team?.name}`);
        break;
      }
      case 'unassign': {
        const zoneId = target.dataset.zone!;
        unassignZone(zoneId);
        showToast(`Zone ${zoneId} unassigned`);
        break;
      }
      case 'close-modal':
        clearSelection();
        break;
      case 'close-pin-modal':
        clearPinSelection();
        break;
      case 'close-ocr-modal':
        closeOcrModal();
        break;
      case 'ocr-set-background': {
        if (state.ocrPreviewImage) {
          setUploadedImage(state.ocrPreviewImage, 'OCR scan');
          closeOcrModal();
          showToast('Scan set as map background');
        }
        break;
      }
      case 'delete-pin': {
        const pinId = target.dataset.pin!;
        deletePin(pinId);
        showToast('Area pin removed');
        break;
      }
    }
  });

  app.addEventListener('blur', (e: Event) => {
    const target = e.target as HTMLElement;
    if (target.dataset.teamEdit) {
      const teamId = target.dataset.teamEdit;
      const newName = target.textContent?.trim() || 'Team';
      updateTeamName(teamId, newName);
    }
  }, true);

  app.addEventListener('keydown', (e: Event) => {
    const target = e.target as HTMLElement;
    if (target.dataset.teamEdit && (e as KeyboardEvent).key === 'Enter') {
      e.preventDefault();
      target.blur();
    }
  });

  const pinForm = document.getElementById('pin-form') as HTMLFormElement | null;
  if (pinForm) {
    pinForm.addEventListener('submit', (e: Event) => {
      e.preventDefault();
      const pinId = pinForm.dataset.pinId!;
      const fd = new FormData(pinForm);
      const membersRaw = String(fd.get('members') ?? '');
      updatePin(pinId, {
        area: Number(fd.get('area')),
        teamName: String(fd.get('teamName')),
        teamLeader: String(fd.get('teamLeader')),
        members: membersRaw.split(',').map(m => m.trim()).filter(Boolean),
        totalTables: Number(fd.get('totalTables')),
        tablesL: Number(fd.get('tablesL')),
        tablesS: Number(fd.get('tablesS')),
      });
      showToast(`Area ${fd.get('area')} saved`);
    });
  }

  const ocrForm = document.getElementById('ocr-form') as HTMLFormElement | null;
  if (ocrForm) {
    ocrForm.addEventListener('submit', (e: Event) => {
      e.preventDefault();
      const fd = new FormData(ocrForm);
      const membersRaw = String(fd.get('members') ?? '');
      updateOcrResult({
        area: Number(fd.get('area')) || undefined,
        teamName: String(fd.get('teamName')) || undefined,
        teamLeader: String(fd.get('teamLeader')) || undefined,
        members: membersRaw.split(',').map(m => m.trim()).filter(Boolean),
        totalTables: Number(fd.get('totalTables')) || undefined,
        tablesL: Number(fd.get('tablesL')) || undefined,
        tablesS: Number(fd.get('tablesS')) || undefined,
      });
      const pin = applyOcrToNewPin();
      if (pin) showToast(`Area ${pin.area} created from OCR`);
    });
  }

  const adminMap = document.getElementById('admin-map');
  if (adminMap) {
    adminMap.addEventListener('click', () => {
      // Zone selection or other admin logic can go here later
    });
  }

  const userMap = document.getElementById('user-map');
  if (userMap) {
    // User map logic can go here later
  }

  bindFileInput('file-input-map', handleMapFile);
  bindFileInput('file-input-ocr', handleOcrFile);
  attachOcrModalListeners(closeOcrModal);
}

function triggerFileInput(id: string): void {
  if (id === 'file-input-map' && isNativeApp()) {
    void handleMapUploadNative();
    return;
  }
  document.getElementById(id)?.click();
}

function bindFileInput(id: string, handler: (file: File) => void): void {
  const input = document.getElementById(id) as HTMLInputElement | null;
  if (!input) return;
  input.addEventListener('change', (e: Event) => {
    const el = e.target as HTMLInputElement;
    const file = el.files?.[0];
    el.value = '';
    if (file) void handler(file);
  });
}

async function handleMapFile(file: File): Promise<void> {
  try {
    showToast(file.name.toLowerCase().endsWith('.pdf') ? 'Rendering PDF…' : 'Loading map…');
    const { dataUrl, kind } = await fileToMapBackground(file);
    setUploadedImage(dataUrl, file.name);
    const label = kind === 'pdf' ? 'PDF page 1' : 'Map';
    showToast(`${label} "${file.name}" set as background. Running OCR scan...`);
    await handleOcrFile(file);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Upload failed');
  }
}

async function handleOcrFile(file: File): Promise<void> {
  if (state.ocrProcessing) return;
  try {
    setOcrProcessing(true, 5, 'Preparing image…');
    const imageUrl = await fileToOcrImageDataUrl(file);
    setOcrProcessing(true, 15, 'Running Tesseract OCR…');
    const { text, confidence } = await runOcrOnImage(imageUrl, (pct, status) => {
      setOcrProcessing(true, Math.max(15, pct), status);
    });
    const parsed = mergeWithTemplate(parsePinFieldsFromOcr(text));
    parsed.confidence = confidence;
    openOcrModal(parsed, imageUrl);
    showToast(`OCR complete (${Math.round(confidence)}% confidence)`);
  } catch (err) {
    setOcrProcessing(false);
    showToast(err instanceof Error ? err.message : 'OCR failed');
  }
}

async function handleMapUploadNative(): Promise<void> {
  const dataUrl = await pickMapImageNative();
  if (dataUrl) {
    setUploadedImage(dataUrl, 'Camera');
    showToast('Map photo set as background');
    return;
  }
  document.getElementById('file-input-map')?.click();
}

function boot(): void {
  if (isNativeApp()) {
    document.documentElement.classList.add('capacitor-native');
  }
  subscribe(render);
  render();
  if (Capacitor.isNativePlatform()) {
    showToast('SolarTrack Beta · proof of concept');
  }
}

boot();
