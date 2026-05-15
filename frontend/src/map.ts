import type { Zone, AreaPin } from './types';
import { statusColors, areaPinColor, getTeam } from './data';
import { state } from './state';

interface ZonePos { x: number; y: number; w: number; h: number; }

export function zonePos(id: string, vbw: number, vbh: number): ZonePos {
  const col = '12345'.indexOf(id[1]);
  const row = 'ABCD'.indexOf(id[0]);
  const zw = Math.floor((vbw - 20) / 5) - 6;
  const zh = Math.floor((vbh - 20) / 4) - 6;
  return { x: 10 + col * (zw + 6), y: 10 + row * (zh + 6), w: zw, h: zh };
}

function panelLines(x: number, y: number, w: number, h: number, stroke: string): string {
  let s = '';
  const rows = 3;
  const ph = Math.floor((h - 10) / rows);
  for (let r = 0; r < rows; r++) {
    const py = y + 5 + r * (ph + 2);
    s += `<rect x="${x + 4}" y="${py}" width="${w - 8}" height="${ph}" fill="none" stroke="${stroke}" stroke-opacity="0.18" stroke-width="0.5" rx="1"/>`;
    s += `<line x1="${x + 4}" y1="${py + ph / 2}" x2="${x + w - 4}" y2="${py + ph / 2}" stroke="${stroke}" stroke-opacity="0.12" stroke-width="0.5"/>`;
  }
  return s;
}

export function renderZoneSVG(zone: Zone, vbw: number, vbh: number, isUser: boolean): string {
  const { id, status, team, output } = zone;
  const p = zonePos(id, vbw, vbh);
  const c = statusColors[status] || statusColors.unassigned;
  const t = getTeam(team);
  const tc = t ? t.color : '#2d3a50';
  const isSel = state.selectedZone === id && !isUser;
  const fs = p.w < 80 ? 8 : 9;

  return `<g class="zone" data-zone="${id}" data-context="${isUser ? 'user' : 'admin'}" style="cursor:${isUser ? 'default' : 'pointer'}">
    <rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="3" fill="${c.fill}" stroke="${isSel ? '#fff' : c.stroke}" stroke-width="${isSel ? 1.5 : 0.7}"/>
    ${panelLines(p.x, p.y, p.w, p.h, c.stroke)}
    ${t ? `<rect x="${p.x}" y="${p.y}" width="2.5" height="${p.h}" rx="1" fill="${tc}" opacity="0.85"/>` : ''}
    <text x="${p.x + p.w / 2}" y="${p.y + p.h / 2 - 3}" text-anchor="middle" font-size="${fs}" font-weight="500" fill="${c.stroke}" font-family="'JetBrains Mono', monospace">${id}</text>
    ${output > 0 ? `<text x="${p.x + p.w / 2}" y="${p.y + p.h / 2 + 9}" text-anchor="middle" font-size="${fs - 1}" fill="${c.stroke}" opacity="0.65" font-family="'JetBrains Mono', monospace">${output}kW</text>` : ''}
    ${status === 'offline' ? `<text x="${p.x + p.w / 2}" y="${p.y + p.h / 2 + 9}" text-anchor="middle" font-size="${fs - 1}" fill="#ef4444" opacity="0.75" font-family="'JetBrains Mono', monospace">OFFLINE</text>` : ''}
    ${status === 'maintenance' ? `<text x="${p.x + p.w / 2}" y="${p.y + p.h / 2 + 9}" text-anchor="middle" font-size="${fs - 1}" fill="#EF9F27" opacity="0.65" font-family="'JetBrains Mono', monospace">MAINT.</text>` : ''}
  </g>`;
}

export function renderAreaPinSVG(pin: AreaPin, sx: number, sy: number, isUser: boolean): string {
  const col = areaPinColor;
  const px = pin.x * sx;
  const py = pin.y * sy;
  const isSel = state.selectedPinId === pin.id && !isUser;
  const r = isSel ? 9 : 7;

  return `<g class="area-pin" data-pin-id="${pin.id}" data-context="${isUser ? 'user' : 'admin'}" style="cursor:pointer">
    <line x1="${px}" y1="${py}" x2="${px}" y2="${py + 16}" stroke="${col}" stroke-width="1.5" opacity="0.85"/>
    <circle cx="${px}" cy="${py}" r="${r + 4}" fill="${col}" opacity="0.15"/>
    <circle cx="${px}" cy="${py}" r="${r}" fill="${col}" stroke="${isSel ? '#fff' : 'none'}" stroke-width="${isSel ? 1.5 : 0}" opacity="0.95"/>
    <text x="${px}" y="${py + 3.5}" text-anchor="middle" font-size="8" font-weight="700" fill="#0e1420" font-family="'JetBrains Mono', monospace">${pin.area}</text>
  </g>`;
}

export function renderAdminMap(): void {
  const zg = document.getElementById('zones-g');
  const pg = document.getElementById('pins-g');
  const ig = document.getElementById('uploaded-img-g');
  if (!zg || !pg) return;

  zg.innerHTML = Object.values(state.zones).map(z => renderZoneSVG(z, 540, 275, false)).join('');
  pg.innerHTML = state.pins.map(p => renderAreaPinSVG(p, 1, 1, false)).join('');

  if (state.showPdfMap) {
    zg.style.display = 'none';
    pg.style.display = 'none';
  } else {
    zg.style.display = 'block';
    pg.style.display = 'block';
  }

  if (ig) {
    ig.innerHTML = state.uploadedImageData
      ? `<image href="${state.uploadedImageData}" x="0" y="0" width="540" height="275" opacity="${state.showPdfMap ? 1 : 0.25}" preserveAspectRatio="xMidYMid slice" style="display:${state.showPdfMap || state.uploadedImageData ? 'block' : 'none'}"/>`
      : '';
  }
}

export function renderUserMap(): void {
  const zg = document.getElementById('u-zones-g');
  const pg = document.getElementById('u-pins-g');
  if (!zg || !pg) return;

  zg.innerHTML = Object.values(state.zones).map(z => renderZoneSVG(z, 680, 370, true)).join('');
  const sx = 680 / 540;
  const sy = 370 / 275;
  pg.innerHTML = state.pins.map(p => renderAreaPinSVG(p, sx, sy, true)).join('');
}

export function getSVGCoords(svgId: string, event: MouseEvent): { x: number; y: number } {
  const svg = document.getElementById(svgId) as SVGSVGElement | null;
  if (!svg) return { x: 0, y: 0 };
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  return {
    x: (event.clientX - r.left) * (vb.width / r.width),
    y: (event.clientY - r.top) * (vb.height / r.height),
  };
}

export function showZoneTooltip(tipId: string, zoneId: string, svgId: string, vbw: number, vbh: number): void {
  const z = state.zones[zoneId];
  if (!z) return;
  const t = getTeam(z.team);
  const svg = document.getElementById(svgId) as SVGSVGElement | null;
  const tip = document.getElementById(tipId);
  if (!svg || !tip) return;

  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const sx = r.width / vb.width;
  const sy = r.height / vb.height;
  const pos = zonePos(zoneId, vbw, vbh);

  tip.innerHTML = `
    <div style="font-weight:500;font-size:12px;color:#f1f5f9;margin-bottom:5px;">Zone ${zoneId}</div>
    <div>Team: <span style="color:${t ? t.color : '#475569'}">${t ? t.name : 'Unassigned'}</span></div>
    <div>Status: <span style="color:#64748b;">${z.status}</span></div>
    ${z.output > 0 ? `<div>Output: <span style="color:#22c55e;">${z.output} kW</span></div>` : ''}
    ${z.efficiency > 0 ? `<div>Efficiency: <span style="color:#94a3b8;">${z.efficiency}%</span></div>` : ''}
    ${z.notes ? `<div style="margin-top:4px;color:#334155;font-size:10px;">${z.notes}</div>` : ''}`;

  const maxLeft = svgId === 'user-map' ? 340 : 260;
  tip.style.left = Math.max(0, Math.min((pos.x + pos.w / 2) * sx - 70, maxLeft)) + 'px';
  tip.style.top = ((pos.y + pos.h) * sy + 4) + 'px';
  tip.style.display = 'block';
}

export function showPinTooltip(tipId: string, pin: AreaPin, svgId: string): void {
  const svg = document.getElementById(svgId) as SVGSVGElement | null;
  const tip = document.getElementById(tipId);
  if (!svg || !tip) return;

  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const sx = r.width / vb.width;
  const sy = r.height / vb.height;

  const members = pin.members.map(m => `= ${m}`).join('<br>');
  tip.innerHTML = `
    <div class="pin-tip-title">Area ${pin.area}</div>
    <div class="pin-tip-row"><span>Team</span><strong>${pin.teamName}</strong></div>
    <div class="pin-tip-row"><span>Leader</span><strong>${pin.teamLeader}</strong></div>
    <div class="pin-tip-members">${members}</div>
    <div class="pin-tip-row"><span>Tables</span><strong>${pin.totalTables}</strong></div>
    <div class="pin-tip-row"><span>-L-</span><strong>${pin.tablesL}</strong> &nbsp; <span>-S-</span><strong>${pin.tablesS}</strong></div>`;

  const maxLeft = svgId === 'user-map' ? 400 : 280;
  tip.style.left = Math.max(0, Math.min(pin.x * sx - 80, maxLeft)) + 'px';
  tip.style.top = (pin.y * sy + 20) + 'px';
  tip.style.display = 'block';
}

export function hideTooltip(tipId: string): void {
  const tip = document.getElementById(tipId);
  if (tip) tip.style.display = 'none';
}
