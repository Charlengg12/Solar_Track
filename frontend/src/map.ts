import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { SolarZone, AreaPin } from './types';
import { statusColors, getTeam } from './data';
import { state, dispatch, subscribe } from './state';

let adminMap: L.Map | null = null;
let userMap: L.Map | null = null;

let adminOverlayLayer: L.LayerGroup | null = null;
let adminZonesLayer: L.LayerGroup | null = null;
let adminPinsLayer: L.LayerGroup | null = null;

let userOverlayLayer: L.LayerGroup | null = null;
let userZonesLayer: L.LayerGroup | null = null;
let userPinsLayer: L.LayerGroup | null = null;

// Cache to prevent redundant repaint lag
let lastImageSource: string | null = null;
let lastZonesHash = '';
let lastPinsHash = '';
let lastSelectedZoneId: string | null = null;
let lastSelectedPinId: string | null = null;
let lastMode: string | null = null;
let lastUserView: string | null = null;

/** Calculates Leaflet bounds for a given zone ID. */
export function getZoneBounds(id: string): [[number, number], [number, number]] {
  const row = 'ABCD'.indexOf(id[0]);
  const col = '12345'.indexOf(id[1]);
  if (row === -1 || col === -1) {
    return [[0, 0], [0, 0]];
  }
  const x0 = col * 20;
  const x1 = x0 + 20;
  const y0 = row * 25;
  const y1 = y0 + 25;
  
  // Latitude goes from bottom 0 to top 100. Longitude 0 to 100.
  return [
    [100 - y1, x0],
    [100 - y0, x1]
  ];
}

/** Get the center of a zone. */
function getZoneCenter(id: string): [number, number] {
  const bounds = getZoneBounds(id);
  return [
    bounds[0][0] + (bounds[1][0] - bounds[0][0]) / 2,
    bounds[0][1] + (bounds[1][1] - bounds[0][1]) / 2,
  ];
}

/** Initialize Leaflet maps exactly once. */
export function initMap(): void {
  const adminEl = document.getElementById('admin-map-container');
  if (adminEl && !adminMap) {
    adminMap = L.map(adminEl, {
      crs: L.CRS.Simple,
      minZoom: 2.2,
      maxZoom: 6,
      zoom: 2.2,
      center: [50, 50],
      zoomControl: false,
      attributionControl: false,
      doubleClickZoom: false,
    });
    
    adminOverlayLayer = L.layerGroup().addTo(adminMap);
    adminZonesLayer = L.layerGroup().addTo(adminMap);
    adminPinsLayer = L.layerGroup().addTo(adminMap);
    
    // Set map bounds to flat simple projection
    adminMap.setMaxBounds([[-10, -10], [110, 110]]);

    // Map clicks
    adminMap.on('click', (e: L.LeafletMouseEvent) => {
      if (state.pinMode) {
        const x = e.latlng.lng;
        const y = 100 - e.latlng.lat;
        dispatch({ type: 'ADD_PIN', payload: { x, y } });
      } else {
        dispatch({ type: 'CLEAR_SELECTION' });
        dispatch({ type: 'CLEAR_PIN_SELECTION' });
      }
    });
  }

  const userEl = document.getElementById('user-map-container');
  if (userEl && !userMap) {
    userMap = L.map(userEl, {
      crs: L.CRS.Simple,
      minZoom: 2.2,
      maxZoom: 6,
      zoom: 2.2,
      center: [50, 50],
      zoomControl: false,
      attributionControl: false,
      doubleClickZoom: false,
    });
    
    userOverlayLayer = L.layerGroup().addTo(userMap);
    userZonesLayer = L.layerGroup().addTo(userMap);
    userPinsLayer = L.layerGroup().addTo(userMap);

    userMap.setMaxBounds([[-10, -10], [110, 110]]);

    // User Map clicks
    userMap.on('click', () => {
      dispatch({ type: 'CLEAR_SELECTION' });
      dispatch({ type: 'CLEAR_PIN_SELECTION' });
    });
  }

  // Subscribe map updates directly to state notify loop
  subscribe(updateMapLayers);
  updateMapLayers();
}

/** Selective Clear and Paint Leaflet layers depending on what mutated. */
export function updateMapLayers(): void {
  if (!adminMap && !userMap) return;

  const currentMode = state.mode;
  const userView = state.userView;

  // Trigger Map resize to ensure container bounds match viewport
  setTimeout(() => {
    if (adminMap && currentMode === 'admin') adminMap.invalidateSize();
    if (userMap && currentMode === 'user' && userView === 'map') userMap.invalidateSize();
  }, 50);

  // 1. Blueprint Image Overlay
  if (state.uploadedImageData !== lastImageSource) {
    lastImageSource = state.uploadedImageData;
    
    // Admin map overlay
    if (adminOverlayLayer && adminMap) {
      adminOverlayLayer.clearLayers();
      if (state.uploadedImageData) {
        L.imageOverlay(state.uploadedImageData, [[0, 0], [100, 100]], {
          opacity: 0.35,
          interactive: false
        }).addTo(adminOverlayLayer);
      }
    }
    
    // User map overlay
    if (userOverlayLayer && userMap) {
      userOverlayLayer.clearLayers();
      if (state.uploadedImageData) {
        L.imageOverlay(state.uploadedImageData, [[0, 0], [100, 100]], {
          opacity: 0.35,
          interactive: false
        }).addTo(userOverlayLayer);
      }
    }
  }

  // Generate hashes to check for modifications
  const zonesHash = JSON.stringify(state.zones);
  const pinsHash = JSON.stringify(state.pins);
  const selectedZoneId = state.selectedZone;
  const selectedPinId = state.selectedPinId;

  const zonesMutated = zonesHash !== lastZonesHash || selectedZoneId !== lastSelectedZoneId || currentMode !== lastMode || userView !== lastUserView;
  const pinsMutated = pinsHash !== lastPinsHash || selectedPinId !== lastSelectedPinId || currentMode !== lastMode || userView !== lastUserView;

  // 2. Zones Selective Layer Paint
  if (zonesMutated) {
    lastZonesHash = zonesHash;
    lastSelectedZoneId = selectedZoneId;
    
    if (adminZonesLayer && currentMode === 'admin') {
      adminZonesLayer.clearLayers();
      Object.values(state.zones).forEach(z => {
        paintZone(z, adminZonesLayer!, false);
      });
    }
    
    if (userZonesLayer && currentMode === 'user' && userView === 'map') {
      userZonesLayer.clearLayers();
      Object.values(state.zones).forEach(z => {
        paintZone(z, userZonesLayer!, true);
      });
    }
  }

  // 3. Pins Selective Layer Paint
  if (pinsMutated) {
    lastPinsHash = pinsHash;
    lastSelectedPinId = selectedPinId;
    
    if (adminPinsLayer && currentMode === 'admin') {
      adminPinsLayer.clearLayers();
      state.pins.forEach(pin => {
        paintPin(pin, adminPinsLayer!, false);
      });
    }
    
    if (userPinsLayer && currentMode === 'user' && userView === 'map') {
      userPinsLayer.clearLayers();
      state.pins.forEach(pin => {
        paintPin(pin, userPinsLayer!, true);
      });
    }
  }

  lastMode = currentMode;
  lastUserView = userView;
}

/** Paint Leaflet Polygon and labels representing a Solar Farm Zone. */
function paintZone(zone: SolarZone, layerGroup: L.LayerGroup, isUser: boolean): void {
  const bounds = getZoneBounds(zone.id);
  const colors = statusColors[zone.status] || statusColors.unassigned;
  const t = getTeam(zone.team);
  const isSel = state.selectedZone === zone.id && !isUser;
  
  // Custom OLED Neon styling: #00ffcc accent color for active zones or selections
  const strokeColor = isSel ? '#ffffff' : (zone.status === 'active' ? '#00ffcc' : colors.stroke);
  
  const polygon = L.polygon(bounds, {
    fillColor: colors.fill,
    fillOpacity: 0.5,
    color: strokeColor,
    weight: isSel ? 2.5 : 1.2,
    className: `tactical-zone-polygon ${zone.status}`,
    interactive: !isUser,
  });

  if (!isUser) {
    polygon.on('mouseover', () => {
      if (!state.pinMode && !state.selectMode) {
        polygon.setStyle({ weight: 2.2, fillOpacity: 0.7 });
      }
    });

    polygon.on('mouseout', () => {
      polygon.setStyle({
        weight: isSel ? 2.5 : 1.2,
        fillOpacity: 0.5
      });
    });

    // Layer click directly delegates to the state dispatch bus
    polygon.on('click', (e: L.LeafletMouseEvent) => {
      L.DomEvent.stopPropagation(e);
      dispatch({ type: 'SELECT_ZONE', payload: zone.id });
    });
  }

  polygon.addTo(layerGroup);

  // Draw HUD label (e.g. "A1" + "kW") in the center of the polygon
  const center = getZoneCenter(zone.id);
  const textHtml = `
    <div class="tactical-zone-label" style="color: ${strokeColor};">
      <div class="zone-name">${zone.id}</div>
      ${zone.output > 0 ? `<div class="zone-kw">${zone.output}kW</div>` : ''}
      ${zone.status === 'offline' ? `<div class="zone-alert red">OFFLINE</div>` : ''}
      ${zone.status === 'maintenance' ? `<div class="zone-alert orange">MAINT</div>` : ''}
    </div>
  `;

  L.marker(center, {
    icon: L.divIcon({
      className: 'leaflet-hud-label-icon',
      html: textHtml,
      iconSize: [60, 30],
      iconAnchor: [30, 15]
    }),
    interactive: false
  }).addTo(layerGroup);

  // Tooltips configuration
  const tooltipHtml = `
    <div class="zone-tip-content">
      <div style="font-weight:600;font-size:12px;color:#00ffcc;margin-bottom:5px;">Zone ${zone.id}</div>
      <div>Team: <span style="color:${t ? t.color : '#64748b'};font-weight:600;">${t ? t.name : 'Unassigned'}</span></div>
      <div>Status: <span style="text-transform:uppercase;font-size:10px;">${zone.status}</span></div>
      ${zone.output > 0 ? `<div>Output: <span style="color:#22c55e;">${zone.output} kW</span></div>` : ''}
      ${zone.efficiency > 0 ? `<div>Efficiency: <span style="color:#94a3b8;">${zone.efficiency}%</span></div>` : ''}
      ${zone.notes ? `<div style="margin-top:4px;color:#ef4444;font-size:10px;font-family:monospace;">// ${zone.notes}</div>` : ''}
    </div>
  `;

  polygon.bindTooltip(tooltipHtml, {
    direction: 'top',
    className: 'leaflet-tactical-tooltip',
    sticky: true
  });
}

/** Paint Area Pins utilizing DivIcon. */
function paintPin(pin: AreaPin, layerGroup: L.LayerGroup, isUser: boolean): void {
  const isSel = state.selectedPinId === pin.id && !isUser;
  const col = '#EF9F27'; // Neon Orange
  const r = isSel ? 9 : 7;
  
  const latlng: [number, number] = [100 - pin.y, pin.x];

  const html = `
    <div class="leaflet-pin-wrapper">
      <svg width="32" height="32" viewBox="-16 -16 32 32" style="overflow:visible;">
        <line x1="0" y1="0" x2="0" y2="16" stroke="${col}" stroke-width="2" opacity="0.85"/>
        <circle cx="0" cy="0" r="${r + 4}" fill="${col}" opacity="0.15"/>
        <circle cx="0" cy="0" r="${r}" fill="${col}" stroke="${isSel ? '#ffffff' : 'none'}" stroke-width="${isSel ? 2 : 0}" opacity="0.95"/>
        <text x="0" y="3" text-anchor="middle" font-size="9" font-weight="900" fill="#000000" font-family="'JetBrains Mono', 'Fira Code', monospace">${pin.area}</text>
      </svg>
    </div>
  `;

  const marker = L.marker(latlng, {
    icon: L.divIcon({
      className: 'leaflet-tactical-pin-icon',
      html,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    }),
    draggable: !isUser,
  });

  marker.on('dragend', () => {
    const newLatLng = marker.getLatLng();
    const x = Math.min(100, Math.max(0, newLatLng.lng));
    const y = Math.min(100, Math.max(0, 100 - newLatLng.lat));
    
    // Modify coordinates in state
    const p = state.pins.find(p => p.id === pin.id);
    if (p) {
      p.x = Math.round(x * 100) / 100;
      p.y = Math.round(y * 100) / 100;
      dispatch({ type: 'UPDATE_PIN', payload: { pinId: pin.id, patch: {} } });
      dispatch({ type: 'SELECT_PIN', payload: pin.id });
    }
  });

  // Layer click dispatches back to states bus
  marker.on('click', (e: L.LeafletMouseEvent) => {
    L.DomEvent.stopPropagation(e);
    dispatch({ type: 'SELECT_PIN', payload: pin.id });
  });

  marker.addTo(layerGroup);

  const membersList = pin.members.map(m => `= ${m}`).join('<br>');
  const tooltipHtml = `
    <div class="pin-tip-content">
      <div class="pin-tip-title">Area ${pin.area}</div>
      <div class="pin-tip-row"><span>Team</span><strong>${pin.teamName}</strong></div>
      <div class="pin-tip-row"><span>Leader</span><strong>${pin.teamLeader}</strong></div>
      <div class="pin-tip-members">${membersList}</div>
      <div class="pin-tip-row"><span>Tables</span><strong>${pin.totalTables}</strong></div>
      <div class="pin-tip-row"><span>-L-</span><strong>${pin.tablesL}</strong> &nbsp; <span>-S-</span><strong>${pin.tablesS}</strong></div>
    </div>
  `;

  marker.bindTooltip(tooltipHtml, {
    direction: 'top',
    className: 'leaflet-tactical-tooltip pin-tooltip',
    sticky: true
  });
}
