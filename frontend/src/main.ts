import './style.css';
import {
  state,
  subscribe,
  dispatch,
  getSelectedPin,
} from './state';
import {
  renderAppShell,
  renderAreaPinModal,
  renderOcrOverlay,
  renderOcrModal,
  renderHistoryStack,
  renderMetricsGrid,
  renderAssignmentControl,
  renderTeamsOverview,
  showToast,
  attachOcrModalListeners,
} from './ui';
import {
  initMap,
  updateMapLayers,
} from './map';
import { renderAllTables } from './table';
import { getTeam } from './data';
import { fileToMapBackground } from './upload';
import { fileToOcrImageDataUrl, runOcrOnImage, parsePinFieldsFromOcr, mergeWithTemplate, getImageDimensions } from './ocr';
import { normalizeBbox } from './coords';
import type { AppMode, TableMode, UserView } from './types';

// Tracks boot state to render app shell only once
let hasBooted = false;

// Coordinates stored for pending OCR apply (relative x/y)
let pendingOcrX = 50;
let pendingOcrY = 50.91;

function render(): void {
  const app = document.getElementById('app');
  if (!app) return;

  if (!hasBooted) {
    app.innerHTML = renderAppShell();
    initMap();
    hasBooted = true;
  }

  // Switch display blocks based on mode to prevent destroying Leaflet canvas
  const adminModeEl = document.getElementById('admin-mode');
  const userModeEl = document.getElementById('user-mode');
  
  if (adminModeEl && userModeEl) {
    adminModeEl.style.display = state.mode === 'admin' ? 'grid' : 'none';
    userModeEl.style.display = state.mode === 'user' ? 'flex' : 'none';
  }

  // Update Left Panel components
  const historyStackMount = document.getElementById('history-stack-mount');
  if (historyStackMount) {
    historyStackMount.innerHTML = renderHistoryStack();
  }

  // Update Right Panel components
  const metricsGridMount = document.getElementById('metrics-grid-mount');
  if (metricsGridMount) {
    metricsGridMount.innerHTML = renderMetricsGrid();
  }
  const assignmentControlMount = document.getElementById('assignment-control-mount');
  if (assignmentControlMount) {
    assignmentControlMount.innerHTML = renderAssignmentControl();
  }
  const teamsOverviewMount = document.getElementById('teams-overview-mount');
  if (teamsOverviewMount) {
    teamsOverviewMount.innerHTML = renderTeamsOverview();
  }

  // Update Admin Mode Indicators
  const indicatorMount = document.getElementById('admin-mode-indicator-mount');
  if (indicatorMount) {
    indicatorMount.innerHTML = `
      ${state.pinMode ? `<div class="mode-indicator pin">Click map to place pin</div>` : ''}
      ${state.selectMode ? `<div class="mode-indicator select">Click a zone to assign team</div>` : ''}
    `;
  }

  // Update Legend visibility
  const adminLegend = document.getElementById('admin-legend');
  if (adminLegend) {
    adminLegend.style.display = state.adminLegendOpen ? 'block' : 'none';
  }
  const userLegend = document.getElementById('user-legend');
  if (userLegend) {
    userLegend.style.display = state.userLegendOpen ? 'block' : 'none';
  }

  // Update Modals
  const pinModal = document.getElementById('pin-modal');
  if (pinModal) {
    pinModal.style.display = state.selectedPinId ? 'block' : 'none';
    if (state.selectedPinId) {
      pinModal.innerHTML = renderAreaPinModal(getSelectedPin()!);
    }
  }

  // User views toggle
  const uviewMap = document.getElementById('uview-map');
  const uviewTable = document.getElementById('uview-table');
  if (uviewMap && uviewTable) {
    uviewMap.style.display = state.userView === 'map' ? 'block' : 'none';
    uviewTable.style.display = state.userView === 'table' ? 'block' : 'none';
  }

  // Render OCR Overlay
  const ocrOverlayMount = document.getElementById('ocr-overlay-mount');
  if (ocrOverlayMount) {
    ocrOverlayMount.innerHTML = renderOcrOverlay();
  }

  // Render OCR Modal
  const ocrModalMount = document.getElementById('ocr-modal-mount');
  if (ocrModalMount) {
    ocrModalMount.innerHTML = state.ocrModalOpen && state.ocrResult ? renderOcrModal(state.ocrResult) : '';
  }

  // Repaint Leaflet Layers selectively
  updateMapLayers();
  
  // Render details tables
  renderAllTables();
}

function attachEvents(): void {
  const app = document.getElementById('app');
  if (!app) return;

  // DOM Action delegation directly through state dispatch
  app.addEventListener('click', (e: Event) => {
    const target = (e.target as HTMLElement).closest('[data-action]') as HTMLElement | null;
    if (!target) return;

    const action = target.dataset.action;
    const value = target.dataset.value;

    switch (action) {
      case 'mode':
        dispatch({ type: 'SET_APP_MODE', payload: value as AppMode });
        break;
      case 'table-mode':
        dispatch({ type: 'SET_TABLE_MODE', payload: value as TableMode });
        break;
      case 'user-view':
        dispatch({ type: 'SET_USER_VIEW', payload: value as UserView });
        break;
      case 'toggle-pin':
        dispatch({ type: 'TOGGLE_PIN_MODE' });
        break;
      case 'toggle-select':
        dispatch({ type: 'TOGGLE_SELECT_MODE' });
        break;
      case 'toggle-admin-legend':
        dispatch({ type: 'TOGGLE_ADMIN_LEGEND' });
        break;
      case 'toggle-user-legend':
        dispatch({ type: 'TOGGLE_USER_LEGEND' });
        break;
      case 'upload':
        triggerFileInput('file-input-map');
        break;
      case 'ocr-upload':
        triggerFileInput('file-input-ocr');
        break;
      case 'switch-blueprint':
        if (value) {
          dispatch({ type: 'SWITCH_ACTIVE_BLUEPRINT', payload: value });
          showToast(`Switched map layout`);
        }
        break;
      case 'assign-team': {
        const zoneId = target.dataset.zone!;
        const teamId = target.dataset.team!;
        const team = getTeam(teamId);
        dispatch({ type: 'ASSIGN_TEAM', payload: { zoneId, teamId } });
        showToast(`Zone ${zoneId} → ${team?.name}`);
        break;
      }
      case 'unassign': {
        const zoneId = target.dataset.zone!;
        dispatch({ type: 'UNASSIGN_ZONE', payload: zoneId });
        showToast(`Zone ${zoneId} unassigned`);
        break;
      }
      case 'close-modal':
        dispatch({ type: 'CLEAR_SELECTION' });
        break;
      case 'close-pin-modal':
        dispatch({ type: 'CLEAR_PIN_SELECTION' });
        break;
      case 'close-ocr-modal':
        dispatch({ type: 'CLOSE_OCR_MODAL' });
        break;
      case 'ocr-set-background': {
        if (state.ocrPreviewImage) {
          dispatch({
            type: 'UPLOAD_NEW_BLUEPRINT',
            payload: { data: state.ocrPreviewImage, fileName: 'OCR scan' }
          });
          dispatch({ type: 'CLOSE_OCR_MODAL' });
          showToast('Scan set as map background');
        }
        break;
      }
      case 'delete-pin': {
        const pinId = target.dataset.pin!;
        dispatch({ type: 'DELETE_PIN', payload: pinId });
        showToast('Area pin removed');
        break;
      }
    }
  });

  // Handle modal submit events inside main delegated container
  app.addEventListener('submit', (e: Event) => {
    const form = e.target as HTMLFormElement;
    
    if (form.id === 'pin-form') {
      e.preventDefault();
      const pinId = form.dataset.pinId!;
      const fd = new FormData(form);
      const membersRaw = String(fd.get('members') ?? '');
      dispatch({
        type: 'UPDATE_PIN',
        payload: {
          pinId,
          patch: {
            area: Number(fd.get('area')),
            teamName: String(fd.get('teamName')),
            teamLeader: String(fd.get('teamLeader')),
            members: membersRaw.split(',').map(m => m.trim()).filter(Boolean),
            totalTables: Number(fd.get('totalTables')),
            tablesL: Number(fd.get('tablesL')),
            tablesS: Number(fd.get('tablesS')),
          }
        }
      });
      showToast(`Area ${fd.get('area')} saved`);
    }

    if (form.id === 'ocr-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const membersRaw = String(fd.get('members') ?? '');
      dispatch({
        type: 'UPDATE_OCR_RESULT',
        payload: {
          area: Number(fd.get('area')) || undefined,
          teamName: String(fd.get('teamName')) || undefined,
          teamLeader: String(fd.get('teamLeader')) || undefined,
          members: membersRaw.split(',').map(m => m.trim()).filter(Boolean),
          totalTables: Number(fd.get('totalTables')) || undefined,
          tablesL: Number(fd.get('tablesL')) || undefined,
          tablesS: Number(fd.get('tablesS')) || undefined,
        }
      });
      // Apply pin in Leaflet projection space using normalized % coordinates
      dispatch({
        type: 'APPLY_OCR_PIN',
        payload: { x: pendingOcrX, y: pendingOcrY }
      });
      showToast(`Area pin created from OCR`);
    }
  });

  bindFileInput('file-input-map', handleMapFile);
  bindFileInput('file-input-ocr', handleOcrFile);
}

function triggerFileInput(id: string): void {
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
    dispatch({
      type: 'UPLOAD_NEW_BLUEPRINT',
      payload: { data: dataUrl, fileName: file.name }
    });
    const label = kind === 'pdf' ? 'PDF page 1' : 'Map';
    showToast(`${label} "${file.name}" imported successfully`);
  } catch (err) {
    showToast(err instanceof Error ? err.message : 'Upload failed');
  }
}

async function handleOcrFile(file: File): Promise<void> {
  if (state.ocrProcessing) return;
  try {
    dispatch({
      type: 'SET_OCR_PROCESSING',
      payload: { active: true, progress: 5, status: 'Preparing image…' }
    });
    const imageUrl = await fileToOcrImageDataUrl(file);
    const dimensions = await getImageDimensions(imageUrl);

    dispatch({
      type: 'SET_OCR_PROCESSING',
      payload: { active: true, progress: 15, status: 'Running Tesseract OCR…' }
    });

    const ocrResult = await runOcrOnImage(imageUrl, (pct, status) => {
      dispatch({
        type: 'SET_OCR_PROCESSING',
        payload: { active: true, progress: Math.max(15, pct), status }
      });
    });

    const parsed = mergeWithTemplate(parsePinFieldsFromOcr(ocrResult.text));
    parsed.confidence = ocrResult.confidence;

    // Use coordinate normalizer utility to convert absolute bounding box into normalized percentage
    if (ocrResult.bbox) {
      const norm = normalizeBbox(ocrResult.bbox, dimensions.width, dimensions.height);
      pendingOcrX = norm.x;
      pendingOcrY = norm.y;
    } else {
      pendingOcrX = 50;
      pendingOcrY = 50.91;
    }

    dispatch({
      type: 'OPEN_OCR_MODAL',
      payload: { result: parsed, previewImage: imageUrl }
    });
    attachOcrModalListeners(() => dispatch({ type: 'CLOSE_OCR_MODAL' }));
    showToast(`OCR complete (${Math.round(ocrResult.confidence)}% confidence)`);
  } catch (err) {
    dispatch({
      type: 'SET_OCR_PROCESSING',
      payload: { active: false }
    });
    showToast(err instanceof Error ? err.message : 'OCR failed');
  }
}

function boot(): void {
  subscribe(render);
  attachEvents();
  render();
}

boot();
