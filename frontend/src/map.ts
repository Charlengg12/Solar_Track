import * as L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { AreaPin } from './types';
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
    // Render pins as markers
    state.pins.forEach(pin => {
      const isSel = state.selectedPinId === pin.id;
      const marker = L.circleMarker([pin.y, pin.x], {
        radius: isSel ? 9 : 7,
        color: isSel ? '#fff' : 'none',
        weight: 2,
        fillColor: areaPinColor,
        fillOpacity: 0.9
      });
      
      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        selectPin(pin.id);
      });
      
      marker.bindTooltip(`Area ${pin.area} (${pin.teamName})`);
      adminLayerGroup.addLayer(marker);
    });
  }
  
  adminLayerGroup.addTo(adminMapInstance);

  if (state.uploadedImageData) {
    if (!adminImageOverlay) {
      // Create a bounding box roughly around the center
      const bounds: L.LatLngBoundsExpression = [
        [defaultCenter[0] - 0.01, defaultCenter[1] - 0.02],
        [defaultCenter[0] + 0.01, defaultCenter[1] + 0.02]
      ];
      adminImageOverlay = L.imageOverlay(state.uploadedImageData, bounds, {
        opacity: state.showPdfMap ? 1.0 : 0.25
      }).addTo(adminMapInstance);
    } else {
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
    const marker = L.circleMarker([pin.y, pin.x], {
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

export function getSVGCoords() { return {x: 0, y: 0}; }
export function showZoneTooltip() {}
export function showPinTooltip() {}
export function hideTooltip() {}
