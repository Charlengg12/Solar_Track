import { teams } from './data';
import { state, getSelectedPin } from './state';
import type { AreaPin } from './types';

function legendHTML(): string {
  return `
    <div class="legend-title">Legend</div>
    <div class="legend-items">
      <div class="legend-item"><div class="legend-swatch" style="background:#1a3a28;border:1px solid #22c55e"></div>Active</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#1a2540;border:1px solid #3b82f6"></div>Assigned</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#2a1a05;border:1px solid #EF9F27"></div>Maintenance</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#2a1010;border:1px solid #ef4444"></div>Offline</div>
      <div class="legend-item"><div class="legend-swatch" style="background:#1a1f2e;border:1px solid #334155"></div>Unassigned</div>
    </div>
    <div class="legend-divider">
      <div class="legend-title" style="margin-bottom:6px">Area pins</div>
      <div class="legend-items" style="gap:4px">
        <div class="legend-item"><div class="legend-dot" style="background:#EF9F27"></div>Team deployment</div>
      </div>
    </div>`;
}

export function renderAppShell(): string {
  return `
    <!-- Header -->
    <header class="app-header">
      <div class="app-logo">
        <div class="logo-icon"><i class="ti ti-sun" aria-hidden="true"></i></div>
        <span class="logo-text">SolarTrack</span>
        <span class="beta-badge" title="Proof of concept — demo data only, not for production">Beta</span>
      </div>
      <div class="mode-toggle">
        <button class="mode-btn ${state.mode === 'admin' ? 'active' : ''}" data-action="mode" data-value="admin">Admin</button>
        <button class="mode-btn ${state.mode === 'user' ? 'active' : ''}" data-action="mode" data-value="user">User</button>
      </div>
      <div class="status-icons">
        <i class="ti ti-wifi" aria-hidden="true"></i>
        <i class="ti ti-battery-2" aria-hidden="true"></i>
      </div>
    </header>

    <!-- Admin Mode -->
    <div id="admin-mode" style="display:${state.mode === 'admin' ? 'flex' : 'none'};flex-direction:column;">
      ${renderAdminToolbar()}
      <div class="map-layout">
        <div class="map-container">
          <div id="admin-map" style="width:100%;height:350px;cursor:${state.pinMode ? 'crosshair' : state.selectMode ? 'pointer' : 'default'}"></div>
          <div id="admin-legend" class="legend-panel" style="display:${state.adminLegendOpen ? 'block' : 'none'}">${legendHTML()}</div>
          ${state.pinMode ? `<div class="mode-indicator pin">Click map to place pin</div>` : ''}
          ${state.selectMode ? `<div class="mode-indicator select">Click a zone to assign team</div>` : ''}
          <div id="pin-modal" class="assign-modal pin-detail-modal" style="display:${state.selectedPinId ? 'block' : 'none'}">
            ${state.selectedPinId ? renderAreaPinModal(getSelectedPin()!) : ''}
          </div>
          <div id="assign-modal" class="assign-modal" style="display:${state.selectedZone ? 'block' : 'none'}">
            ${state.selectedZone ? renderAssignModal(state.selectedZone) : ''}
          </div>
          <div id="zone-tip" class="zone-tooltip" style="display:none"></div>
        </div>
        ${renderSidebar()}
      </div>
      ${renderTableSection()}
      ${renderOcrOverlay()}
      ${state.ocrModalOpen ? renderOcrModal() : ''}
    </div>

    <!-- User Mode -->
    <div id="user-mode" style="display:${state.mode === 'user' ? 'flex' : 'none'};flex-direction:column;">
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
        <div id="user-map" style="width:100%;height:450px;display:block;"></div>
        <div id="user-legend" class="legend-panel" style="display:${state.userLegendOpen ? 'block' : 'none'};top:10px;right:10px;">${legendHTML()}</div>
        <div id="u-zone-tip" class="zone-tooltip" style="display:none"></div>
        <div id="u-pin-tip" class="zone-tooltip pin-tooltip" style="display:none"></div>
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

    <!-- Toast -->
    <div id="toast" class="toast">
      <i class="ti ti-check" aria-hidden="true"></i>
      <span id="toast-msg"></span>
    </div>`;
}

function renderAdminToolbar(): string {
  return `
    <div class="toolbar">
      <button class="tool-btn active-accent" data-action="upload">
        <i class="ti ti-upload" aria-hidden="true"></i> Upload Map
      </button>
      <button class="tool-btn" data-action="ocr-scan" ${state.ocrProcessing ? 'disabled' : ''}>
        <i class="ti ti-scan" aria-hidden="true"></i> OCR Scan
      </button>
      <button class="tool-btn ${state.pinMode ? 'active-accent' : ''}" data-action="toggle-pin">
        <i class="ti ti-map-pin" aria-hidden="true"></i> Add Pin
      </button>
      <button class="tool-btn ${state.selectMode ? 'active-blue' : ''}" data-action="toggle-select">
        <i class="ti ti-hand-click" aria-hidden="true"></i> Select Zone
      </button>
      <div class="spacer"></div>
      ${state.uploadedImageData ? `<button class="tool-btn ${state.showPdfMap ? 'active-accent' : ''}" data-action="toggle-pdf-map"><i class="ti ti-exchange" aria-hidden="true"></i> ${state.showPdfMap ? 'Show Vector Map' : 'Show PDF Map'}</button>` : ''}
      <button class="tool-btn" data-action="toggle-admin-legend">
        <i class="ti ti-list-details" aria-hidden="true"></i> Legend
      </button>
    </div>`;
}

function renderAreaPinModal(pin: AreaPin): string {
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

function renderAssignModal(zoneId: string): string {
  const zone = state.zones[zoneId];
  return `
    <div class="modal-title">Zone <span style="color:var(--accent);font-family:var(--font-mono)">${zoneId}</span></div>
    <div class="modal-subtitle">Assign a team to this area</div>
    <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px;">
      ${teams.map(t => `
        <button class="modal-team-btn" data-action="assign-team" data-zone="${zoneId}" data-team="${t.id}"
          style="background:${t.bg};border:1px solid ${t.color}33;color:${t.color}">
          <div class="team-dot" style="background:${t.color}"></div>
          ${t.name}${zone?.team === t.id ? ' ✓' : ''}
        </button>`).join('')}
    </div>
    <div class="modal-actions">
      <button class="modal-action danger" data-action="unassign" data-zone="${zoneId}">Unassign</button>
      <button class="modal-action cancel" data-action="close-modal">Cancel</button>
    </div>`;
}

function renderSidebar(): string {
  const zones = Object.values(state.zones);
  const total = zones.length;
  const active = zones.filter(z => z.status === 'active').length;
  const offline = zones.filter(z => z.status === 'offline').length;
  const maint = zones.filter(z => z.status === 'maintenance').length;
  const totalKW = zones.reduce((s, z) => s + z.output, 0);

  return `
    <div class="sidebar">
      <div class="sidebar-title">Teams</div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        ${teams.map(t => {
          const cnt = zones.filter(z => z.team === t.id).length;
          const act = zones.filter(z => z.team === t.id && z.status === 'active').length;
          return `
            <div class="team-card" style="background:${t.bg};border:1px solid ${t.color}22">
              <div class="team-header">
                <div class="team-dot" style="background:${t.color}"></div>
                <span class="team-name" style="color:${t.color}" contenteditable="true" spellcheck="false" data-team-edit="${t.id}">${t.name}</span>
              </div>
              <div class="team-info">${cnt} zones · ${act} active</div>
            </div>`;
        }).join('')}
      </div>
      <div class="sidebar-divider">
        <div class="sidebar-title" style="margin-bottom:7px">Summary</div>
        <div style="display:flex;flex-direction:column;gap:4px;">
          <div class="stat-row"><span>Active</span><span style="color:#22c55e">${active}/${total}</span></div>
          <div class="stat-row"><span>Offline</span><span style="color:#ef4444">${offline}</span></div>
          <div class="stat-row"><span>Maintenance</span><span style="color:#EF9F27">${maint}</span></div>
          <div style="margin-top:4px;padding-top:4px;border-top:1px solid var(--border-subtle);" class="stat-row">
            <span>Total</span><span style="color:var(--text-muted)">${totalKW} kW</span>
          </div>
        </div>
      </div>
    </div>`;
}

function renderTableSection(): string {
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

function renderOcrOverlay(): string {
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

function renderOcrModal(): string {
  const results = state.ocrResults;
  const count = results.length;
  
  return `
    <div class="ocr-modal-backdrop" id="ocr-modal-backdrop">
      <div class="ocr-modal multi-ocr-modal" id="ocr-modal-panel">
        <div class="modal-title">OCR scan results</div>
        <div class="modal-subtitle">Detected ${count} areas. Review the data and spatial placement below.</div>
        
        <div class="ocr-results-scroll">
          ${results.map((r, i) => `
            <div class="ocr-result-card" data-index="${i}">
              <div class="ocr-card-header">
                <span class="ocr-card-tag">Area ${r.area ?? '?'}</span>
                <span class="ocr-card-coords">Pos: ${r.x ? Math.round(r.x * 100) : '?'}, ${r.y ? Math.round(r.y * 100) : '?'}</span>
              </div>
              <div class="ocr-card-grid">
                <label class="pin-field"><span>Team</span><input type="text" data-field="teamName" value="${r.teamName ?? ''}" /></label>
                <label class="pin-field"><span>Leader</span><input type="text" data-field="teamLeader" value="${r.teamLeader ?? ''}" /></label>
                <label class="pin-field"><span>Tables</span><input type="number" data-field="totalTables" value="${r.totalTables ?? 0}" /></label>
                <label class="pin-field"><span>-L-</span><input type="number" data-field="tablesL" value="${r.tablesL ?? 0}" /></label>
                <label class="pin-field"><span>-S-</span><input type="number" data-field="tablesS" value="${r.tablesS ?? 0}" /></label>
                <label class="pin-field full-width"><span>Members</span><input type="text" data-field="members" value="${(r.members ?? []).join(', ')}" /></label>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="modal-actions">
          <button type="button" class="modal-action cancel" data-action="close-ocr-modal">Discard</button>
          <button type="button" class="modal-action" data-action="ocr-set-background">Use map as background</button>
          <button type="button" class="modal-action save" data-action="ocr-apply">Apply ${count} pins to map</button>
        </div>
      </div>
    </div>`;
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
