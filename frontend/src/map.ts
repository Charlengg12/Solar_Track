import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { areaPinColor } from './data';
import { state } from './state';
import { addAreaPin, selectPin } from './state';

let adminMapInstance: L.Map | null = null;
let userMapInstance: L.Map | null = null;
let adminImageOverlay: L.ImageOverlay | null = null;

// Default coords (example: solar farm in California)
const defaultCenter: L.LatLngTuple = [35.3, -119.0];

export function initMaps(): void {
  // Try to find the container
  const adminEl = document.getElementById('admin-map');
  if (adminEl && !adminMapInstance) {
    adminMapInstance = L.map('admin-map').setView(defaultCenter, 15);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(adminMapInstance);

    adminMapInstance.on('click', (e) => {
      if (state.pinMode) {
        addAreaPin(e.latlng.lng, e.latlng.lat);
      }
    });
  }

  const userEl = document.getElementById('user-map');
  if (userEl && !userMapInstance) {
    userMapInstance = L.map('user-map').setView(defaultCenter, 15);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(userMapInstance);
  }
}

let adminLayerGroup = L.layerGroup();
let userLayerGroup = L.layerGroup();

export function renderAdminMap(): void {
  if (!adminMapInstance) initMaps();
  if (!adminMapInstance) return;

  adminLayerGroup.clearLayers();
  
  if (!state.showPdfMap) {
    state.pins.forEach(pin => {
      const isSel = state.selectedPinId === pin.id;
      
      let bounds: L.LatLngBounds;
      if (pin.x <= 1 && pin.y <= 1 && adminImageOverlay) {
        const center = translateRelative(pin.x, pin.y, adminImageOverlay.getBounds());
        // Calculate corner latlngs based on relative w/h
        const w = pin.w || 0.05;
        const h = pin.h || 0.05;
        const overlayBounds = adminImageOverlay.getBounds();
        const latSpan = overlayBounds.getNorthEast().lat - overlayBounds.getSouthWest().lat;
        const lngSpan = overlayBounds.getNorthEast().lng - overlayBounds.getSouthWest().lng;
        
        const sw = L.latLng(center.lat - (h/2 * latSpan), center.lng - (w/2 * lngSpan));
        const ne = L.latLng(center.lat + (h/2 * latSpan), center.lng + (w/2 * lngSpan));
        bounds = L.latLngBounds(sw, ne);
      } else {
        // Fallback for manual pins
        bounds = L.latLngBounds([pin.y - 0.001, pin.x - 0.002], [pin.y + 0.001, pin.x + 0.002]);
      }

      const rect = L.rectangle(bounds, {
        color: isSel ? '#fff' : areaPinColor,
        weight: isSel ? 3 : 1,
        fillColor: areaPinColor,
        fillOpacity: isSel ? 0.4 : 0.2,
        className: 'editable-block'
      }).addTo(adminLayerGroup);

      // Add text label inside the block
      const labelHtml = `
        <div class="block-label" style="border-left: 2px solid ${areaPinColor}">
          <div class="block-id">Area ${pin.area}</div>
          <div class="block-team">${pin.teamName}</div>
          <div class="block-tables">${pin.totalTables} Tbls</div>
        </div>
      `;
      
      L.marker(bounds.getCenter(), {
        icon: L.divIcon({
          className: 'block-content-icon',
          html: labelHtml,
          iconSize: [80, 40],
          iconAnchor: [40, 20]
        }),
        interactive: false
      }).addTo(adminLayerGroup);

      rect.on('click', () => {
        selectPin(pin.id);
      });
    });
  }
  
  adminLayerGroup.addTo(adminMapInstance);

  if (state.uploadedImageData) {
    if (!adminImageOverlay) {
      // Use suggested bounds if available, otherwise default fallback
      const bounds: L.LatLngBoundsExpression = state.suggestedBounds 
        ? [[state.suggestedBounds[0], state.suggestedBounds[1]], [state.suggestedBounds[2], state.suggestedBounds[3]]]
        : [
            [defaultCenter[0] - 0.01, defaultCenter[1] - 0.02],
            [defaultCenter[0] + 0.01, defaultCenter[1] + 0.02]
          ];
          
      adminImageOverlay = L.imageOverlay(state.uploadedImageData, bounds, {
        opacity: state.showPdfMap ? 1.0 : 0.25
      }).addTo(adminMapInstance);
    } else {
      if (state.suggestedBounds) {
        const b = state.suggestedBounds;
        adminImageOverlay.setBounds(L.latLngBounds([b[0], b[1]], [b[2], b[3]]));
      }
      adminImageOverlay.setUrl(state.uploadedImageData);
      adminImageOverlay.setOpacity(state.showPdfMap ? 1.0 : 0.25);
    }
  }
}

export function renderUserMap(): void {
  if (!userMapInstance) initMaps();
  if (!userMapInstance) return;

  userLayerGroup.clearLayers();
  
  state.pins.forEach(pin => {
    let pos: L.LatLngExpression;
    if (pin.x <= 1 && pin.y <= 1 && adminImageOverlay) {
      pos = translateRelative(pin.x, pin.y, adminImageOverlay.getBounds());
    } else {
      pos = [pin.y, pin.x];
    }

    const marker = L.circleMarker(pos, {
      radius: 7,
      color: 'none',
      fillColor: areaPinColor,
      fillOpacity: 0.9
    });
    marker.bindTooltip(`Area ${pin.area} (${pin.teamName})`);
    userLayerGroup.addLayer(marker);
  });
  
  userLayerGroup.addTo(userMapInstance);
}

function translateRelative(x: number, y: number, bounds: L.LatLngBounds): L.LatLng {
  const sw = bounds.getSouthWest();
  const ne = bounds.getNorthEast();
  const lat = sw.lat + (1 - y) * (ne.lat - sw.lat);
  const lng = sw.lng + x * (ne.lng - sw.lng);
  return L.latLng(lat, lng);
}

export function getSVGCoords() { return {x: 0, y: 0}; }
export function showZoneTooltip() {}
export function showPinTooltip() {}
export function hideTooltip() {}
