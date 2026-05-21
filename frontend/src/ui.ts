import { teams } from './data';
import { state, getSelectedPin } from './state';
import type { AreaPin, OcrExtractedPin } from './types';

function legendHTML(): string {
  return `
    <div class="legend-title">Legend</div>
    <div class="legend-items">
      <div class="legend-item"><div class="legend-swatch" style="background:#1a3a28;border:1px solid #22c55e"></div>Active</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#1a2540;border:1px solid #3b82f6"></div>Assigned</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#2a1a05;border:1px solid #EF9F27"></div>Maintenance</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#2a1010;border:1px solid #ef4444"></div>Offline</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#191f30;border:1px solid #2d3a50"></div>Unassigned</div>
    </div>
    <div class="legend-divider">
      <div class="legend-title" style="margin-bottom:6px">Area pins</div>
      <div class="legend-items" style="gap:4px">
        <div class="legend-item"><div class="legend-dot" style="background:#EF9F27"></div>Team deployment</div>
      </div>
    </div>`;
}

/** Mounts the structural skeleton once. Leaflet containers are preserved. */
export function renderAppShell(): string {
  return `
    <!-- Header -->
    <header class="app-header">
      <div class="app-logo">
        <div class="logo-icon"><i class="ti ti-sun" aria-hidden="true"></i></div>
        <span class="logo-text">SolarTrack</span>
        <span class="beta-badge" title="Proof of concept — demo data only">Beta</span>
      </div>
      
      <!-- Toolbar Controls -->
      <div class="app-mode-toolbar">
        <div class="mode-toggle">
          <button class="mode-btn ${state.mode === 'admin' ? 'active' : ''}" data-action="mode" data-value="admin">Admin</button>
          <button class="mode-btn ${state.mode === 'user' ? 'active' : ''}" data-action="mode" data-value="user">User</button>
        </div>
        
        <button class="tool-btn" data-action="ocr-upload" ${state.ocrProcessing ? 'disabled' : ''}>
          <i class="ti ti-file-text" aria-hidden="true"></i> OCR Upload
        </button>
        <button class="tool-btn ${state.pinMode ? 'active-accent' : ''}" data-action="toggle-pin">
          <i class="ti ti-map-pin" aria-hidden="true"></i> Add Pin
        </button>
        <button class="tool-btn ${state.selectMode ? 'active-blue' : ''}" data-action="toggle-select">
          <i class="ti ti-hand-click" aria-hidden="true"></i> Select Zone
        </button>
      </div>

      <div class="status-icons">
        <i class="ti ti-wifi" aria-hidden="true"></i>
        <i class="ti ti-battery-2" aria-hidden="true"></i>
      </div>
    </header>

    <!-- Admin Mode Container -->
    <div id="admin-mode" style="display:${state.mode === 'admin' ? 'grid' : 'none'};" class="hud-main-layout">
      <!-- Left Panel: Upload Box & Map History Stack -->
      <aside class="hud-panel left-panel">
        <div class="panel-section-title">BLUEPRINT IMPORT</div>
        ${renderUploadBox()}
        
        <div class="panel-section-title" style="margin-top:20px;">MAP REVISION HISTORY</div>
        <div class="history-stack-container" id="history-stack-mount">
          ${renderHistoryStack()}
        </div>
      </aside>

      <!-- Center Panel: Map Viewport -->
      <main class="hud-center-viewport">
        <div class="map-container-wrapper">
          <!-- Leaflet Map Mount Point -->
          <div id="admin-map-container" style="width:100%; height:450px; background:#000000; position:relative; outline:none; border:none; z-index: 1;"></div>
          
          <div id="admin-legend" class="legend-panel" style="display:${state.adminLegendOpen ? 'block' : 'none'}; z-index: 5;">${legendHTML()}</div>
          
          <div id="admin-mode-indicator-mount">
            ${state.pinMode ? `<div class="mode-indicator pin">Click map to place pin</div>` : ''}
            ${state.selectMode ? `<div class="mode-indicator select">Click a zone to assign team</div>` : ''}
          </div>
          
          <div id="pin-modal" class="assign-modal pin-detail-modal" style="display:${state.selectedPinId ? 'block' : 'none'}; z-index: 20;">
            ${state.selectedPinId ? renderAreaPinModal(getSelectedPin()!) : ''}
          </div>
        </div>
      </main>

      <!-- Right Panel: Metrics Card Grid & Team Assignments -->
      <aside class="hud-panel right-panel">
        <div class="panel-section-title">REAL-TIME METRICS</div>
        <div id="metrics-grid-mount">${renderMetricsGrid()}</div>
        
        <div class="panel-section-title" style="margin-top:20px;">ZONE CONTROLLER</div>
        <div id="assignment-control-mount">${renderAssignmentControl()}</div>

        <div class="panel-section-title" style="margin-top:20px;">TEAMS OVERVIEW</div>
        <div id="teams-overview-mount">${renderTeamsOverview()}</div>
      </aside>

      <!-- Bottom: Details Table -->
      <footer class="hud-bottom-table">
        ${renderTableSection()}
      </footer>
    </div>

    <!-- User Mode Container -->
    <div id="user-mode" style="display:${state.mode === 'user' ? 'flex' : 'none'};flex-direction:column;" class="hud-user-layout">
      <div class="user-toolbar">
        <div class="mode-toggle">
          <button class="mode-btn ${state.userView === 'map' ? 'active' : ''}" data-action="user-view" data-value="map">
            <i class="ti ti-map" style="font-size:12px" aria-hidden="true"></i> Map
          </button>
          <button class="mode-btn ${state.userView === 'table' ? 'active' : ''}" data-action="user-view" data-value="table">
            <i class="ti ti-table" style="font-size:12px" aria-hidden="true"></i> Table
          </button>
        </div>
        <div class="spacer"></div>
        <button class="tool-btn" data-action="toggle-user-legend">
          <i class="ti ti-list-details" aria-hidden="true"></i> Legend
        </button>
      </div>
      
      <div id="uview-map" style="display:${state.userView === 'map' ? 'block' : 'none'};position:relative;">
        <div id="user-map-container" style="width:100%; height:450px; background:#000000; position:relative; outline:none; border:none; z-index: 1;"></div>
        <div id="user-legend" class="legend-panel" style="display:${state.userLegendOpen ? 'block' : 'none'};top:10px;right:10px; z-index: 5;">${legendHTML()}</div>
      </div>
      
      <div id="uview-table" class="user-table-container" style="display:${state.userView === 'table' ? 'block' : 'none'}">
        <table>
          <thead>
            <tr>
              <th>Zone</th><th>Team</th><th>Status</th>
              <th class="right">Output kW</th><th class="right">Efficiency</th><th class="right">Temp °C</th>
            </tr>
          </thead>
          <tbody id="u-tbody"></tbody>
        </table>
      </div>
    </div>

    <!-- OCR Overlay Mount -->
    <div id="ocr-overlay-mount">${renderOcrOverlay()}</div>
    
    <!-- OCR Modal Mount -->
    <div id="ocr-modal-mount">
      ${state.ocrModalOpen && state.ocrResult ? renderOcrModal(state.ocrResult) : ''}
    </div>

    <!-- Toast -->
    <div id="toast" class="toast">
      <i class="ti ti-check" aria-hidden="true"></i>
      <span id="toast-msg"></span>
    </div>`;
}

function renderUploadBox(): string {
  return `
    <div class="upload-box" data-action="upload">
      <i class="ti ti-upload upload-icon"></i>
      <div class="upload-text">UPLOAD BLUEPRINT</div>
      <div class="upload-subtext">Tap to select PDF or image</div>
    </div>`;
}

export function renderHistoryStack(): string {
  return state.blueprintHistory.map(record => {
    const isActive = record.id === state.activeBlueprintId;
    const dateLabel = new Date(record.uploadedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `
      <div class="history-item ${isActive ? 'active' : ''}" data-action="switch-blueprint" data-value="${record.id}">
        <div class="history-meta">
          <span class="history-name">${escapeHtml(record.fileName)}</span>
          <span class="history-date">${dateLabel}</span>
        </div>
        <div class="history-pins">${record.pinCount} pins synced</div>
      </div>`;
  }).join('');
}

export function renderMetricsGrid(): string {
  const zones = Object.values(state.zones);
  const total = zones.length;
  const active = zones.filter(z => z.status === 'active').length;
  const offline = zones.filter(z => z.status === 'offline').length;
  const maint = zones.filter(z => z.status === 'maintenance').length;
  const totalKW = zones.reduce((s, z) => s + z.output, 0);

  return `
    <div class="metrics-grid">
      <div class="metric-card active-card">
        <div class="metric-value">${active}/${total}</div>
        <div class="metric-label">ACTIVE ZONES</div>
      </div>
      <div class="metric-card power-card">
        <div class="metric-value">${totalKW} kW</div>
        <div class="metric-label">SYSTEM GENERATION</div>
      </div>
      <div class="metric-card offline-card">
        <div class="metric-value">${offline}</div>
        <div class="metric-label">OFFLINE (ALERTS)</div>
      </div>
      <div class="metric-card maint-card">
        <div class="metric-value">${maint}</div>
        <div class="metric-label">IN MAINTENANCE</div>
      </div>
    </div>`;
}

export function renderAssignmentControl(): string {
  if (!state.selectedZone) {
    return `
      <div class="assignment-placeholder">
        // SELECT A ZONE ON THE MAP TO ASSIGN OR CONFIGURE
      </div>`;
  }
  const zone = state.zones[state.selectedZone];
  return `
    <div class="assignment-control-panel">
      <div class="assignment-header">
        <span class="assign-zone-id">ZONE: ${zone.id}</span>
        <span class="status-badge ${zone.status}">${zone.status.toUpperCase()}</span>
      </div>
      <div class="team-selector-grid">
        ${teams.map(t => {
          const isAssigned = zone.team === t.id;
          return `
            <button class="team-assign-btn ${isAssigned ? 'active' : ''}" data-action="assign-team" data-zone="${zone.id}" data-team="${t.id}"
              style="--t-color: ${t.color}; --t-bg: ${t.bg}">
              <div class="team-dot" style="background:${t.color}"></div>
              <span>${t.name}</span>
            </button>`;
        }).join('')}
      </div>
      <div class="assignment-actions">
        <button class="control-action-btn unassign-btn" data-action="unassign" data-zone="${zone.id}">UNASSIGN ZONE</button>
      </div>
    </div>`;
}

export function renderTeamsOverview(): string {
  const zones = Object.values(state.zones);
  return `
    <div class="teams-overview-list">
      ${teams.map(t => {
        const cnt = zones.filter(z => z.team === t.id).length;
        const act = zones.filter(z => z.team === t.id && z.status === 'active').length;
        return `
          <div class="team-status-row" style="border-left: 2px solid ${t.color}">
            <span class="team-name" style="color:${t.color}">${t.name}</span>
            <span class="team-stats">${cnt} zones (${act} active)</span>
          </div>`;
      }).join('')}
    </div>`;
}

export function renderAreaPinModal(pin: AreaPin): string {
  const membersList = pin.members.map(m => `<li>= ${m}</li>`).join('');
  return `
    <div class="modal-title">Area <span style="color:var(--accent);font-family:var(--font-mono)">${pin.area}</span></div>
    <div class="modal-subtitle">Team deployment details</div>
    <form id="pin-form" class="pin-form" data-pin-id="${pin.id}">
      <label class="pin-field">
        <span>Area</span>
        <input type="number" name="area" value="${pin.area}" min="1" required />
      </label>
      <label class="pin-field">
        <span>Team Name</span>
        <input type="text" name="teamName" value="${pin.teamName}" required />
      </label>
      <label class="pin-field">
        <span>Team Leader</span>
        <input type="text" name="teamLeader" value="${pin.teamLeader}" required />
      </label>
      <label class="pin-field pin-field-members">
        <span>Members</span>
        <ul class="pin-members-list">${membersList}</ul>
        <input type="text" name="members" value="${pin.members.join(', ')}" placeholder="Comma-separated names" />
      </label>
      <label class="pin-field">
        <span>Total Tables</span>
        <input type="number" name="totalTables" value="${pin.totalTables}" min="0" required />
      </label>
      <div class="pin-tables-row">
        <label class="pin-field">
          <span>-L-</span>
          <input type="number" name="tablesL" value="${pin.tablesL}" min="0" required />
        </label>
        <label class="pin-field">
          <span>-S-</span>
          <input type="number" name="tablesS" value="${pin.tablesS}" min="0" required />
        </label>
      </div>
      <div class="modal-actions">
        <button type="button" class="modal-action danger" data-action="delete-pin" data-pin="${pin.id}">Delete</button>
        <button type="button" class="modal-action cancel" data-action="close-pin-modal">Close</button>
        <button type="submit" class="modal-action save">Save</button>
      </div>
    </form>`;
}

export function renderTableSection(): string {
  return `
    <div>
      <div class="table-tabs">
        <button class="tab-btn ${state.tableMode === 'summary' ? 'active' : ''}" data-action="table-mode" data-value="summary">Summary</button>
        <button class="tab-btn ${state.tableMode === 'detail' ? 'active' : ''}" data-action="table-mode" data-value="detail">Detailed</button>
        <div class="spacer"></div>
        <span id="tbl-count" style="align-self:center;font-size:10px;color:var(--text-ghost)"></span>
      </div>
      <div class="table-container">
        <table id="tbl-summary" style="display:${state.tableMode === 'summary' ? 'table' : 'none'}">
          <thead><tr>
            <th>Zone</th><th>Team</th><th>Status</th><th class="right">Output kW</th>
          </tr></thead>
          <tbody id="sum-body"></tbody>
        </table>
        <table id="tbl-detail" style="display:${state.tableMode === 'detail' ? 'table' : 'none'};min-width:580px">
          <thead><tr>
            <th>Zone</th><th>Team</th><th>Status</th><th class="right">kW</th>
            <th class="right">Panels</th><th class="right">Efficiency</th>
            <th class="right">Temp °C</th><th>Last Check</th><th>Notes</th>
          </tr></thead>
          <tbody id="det-body"></tbody>
        </table>
      </div>
    </div>`;
}

export function renderOcrOverlay(): string {
  if (!state.ocrProcessing) return '';
  return `
    <div class="ocr-overlay">
      <div class="ocr-spinner"></div>
      <div class="ocr-overlay-title">Running OCR…</div>
      <div class="ocr-overlay-status">${state.ocrStatus || 'Initializing'}</div>
      <div class="ocr-progress-bar"><div class="ocr-progress-fill" style="width:${state.ocrProgress}%"></div></div>
      <div class="ocr-overlay-pct">${state.ocrProgress}%</div>
    </div>`;
}

export function renderOcrModal(r: OcrExtractedPin): string {
  const conf = r.confidence != null ? `${Math.round(r.confidence)}% confidence` : '';
  const members = (r.members ?? []).map(m => `<li>= ${m}</li>`).join('') || '<li class="muted">No members detected</li>';
  return `
    <div class="ocr-modal-backdrop" id="ocr-modal-backdrop">
      <div class="ocr-modal" id="ocr-modal-panel">
        <div class="modal-title">OCR results</div>
        <div class="modal-subtitle">${conf} — review and apply to a new area pin</div>
        ${state.ocrPreviewImage ? `<img class="ocr-preview-thumb" src="${state.ocrPreviewImage}" alt="Scanned preview" />` : ''}
        <form id="ocr-form" class="pin-form">
          <label class="pin-field"><span>Area</span><input name="area" type="number" value="${r.area ?? ''}" min="1" /></label>
          <label class="pin-field"><span>Team Name</span><input name="teamName" value="${r.teamName ?? ''}" /></label>
          <label class="pin-field"><span>Team Leader</span><input name="teamLeader" value="${r.teamLeader ?? ''}" /></label>
          <label class="pin-field"><span>Members (comma-separated)</span><input name="members" value="${(r.members ?? []).join(', ')}" /></label>
          <label class="pin-field"><span>Total Tables</span><input name="totalTables" type="number" value="${r.totalTables ?? ''}" min="0" /></label>
          <div class="pin-tables-row">
            <label class="pin-field"><span>-L-</span><input name="tablesL" type="number" value="${r.tablesL ?? ''}" min="0" /></label>
            <label class="pin-field"><span>-S-</span><input name="tablesS" type="number" value="${r.tablesS ?? ''}" min="0" /></label>
          </div>
          <details class="ocr-raw-details">
            <summary>Raw OCR text</summary>
            <pre class="ocr-raw-text">${escapeHtml(r.rawText.slice(0, 4000))}</pre>
          </details>
          <ul class="pin-members-list ocr-members-preview">${members}</ul>
          <div class="modal-actions">
            <button type="button" class="modal-action cancel" data-action="close-ocr-modal">Cancel</button>
            <button type="button" class="modal-action" data-action="ocr-set-background">Use as map</button>
            <button type="submit" class="modal-action save">Apply as area pin</button>
          </div>
        </form>
      </div>
    </div>`;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function attachOcrModalListeners(close: () => void): void {
  const backdrop = document.getElementById('ocr-modal-backdrop');
  backdrop?.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export function showToast(msg: string): void {
  const t = document.getElementById('toast');
  const m = document.getElementById('toast-msg');
  if (!t || !m) return;
  m.textContent = msg;
  t.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}
