import type { Zone } from './types';
import { getTeam } from './data';
import { state } from './state';

function badge(status: string): string {
  const m: Record<string, { bg: string; c: string; l: string }> = {
    active: { bg: 'rgba(34,197,94,0.1)', c: '#22c55e', l: 'Active' },
    assigned: { bg: 'rgba(59,130,246,0.1)', c: '#3b82f6', l: 'Assigned' },
    maintenance: { bg: 'rgba(239,159,39,0.1)', c: '#EF9F27', l: 'Maintenance' },
    offline: { bg: 'rgba(239,68,68,0.1)', c: '#ef4444', l: 'Offline' },
    unassigned: { bg: 'rgba(45,58,80,0.15)', c: '#475569', l: 'Unassigned' },
  };
  const b = m[status] || m.unassigned;
  return `<span class="badge" style="background:${b.bg};color:${b.c}">${b.l}</span>`;
}

function teamCell(z: Zone): string {
  const t = getTeam(z.team);
  return t
    ? `<span style="color:${t.color}">${t.name}</span>`
    : `<span style="color:var(--text-ghost)">—</span>`;
}

export function renderSummaryTable(): void {
  const body = document.getElementById('sum-body');
  if (!body) return;
  const zones = Object.values(state.zones);

  body.innerHTML = zones.map((z, i) => `
    <tr style="background:${i % 2 ? 'rgba(255,255,255,0.013)' : 'transparent'}">
      <td class="td-mono">${z.id}</td>
      <td class="td">${teamCell(z)}</td>
      <td class="td">${badge(z.status)}</td>
      <td class="td-mono td-right" style="color:${z.output > 0 ? '#94a3b8' : 'var(--text-ghost)'}">${z.output > 0 ? z.output : '—'}</td>
    </tr>`).join('');
}

export function renderDetailTable(): void {
  const body = document.getElementById('det-body');
  if (!body) return;
  const zones = Object.values(state.zones);

  body.innerHTML = zones.map((z, i) => `
    <tr style="background:${i % 2 ? 'rgba(255,255,255,0.013)' : 'transparent'}">
      <td class="td-mono">${z.id}</td>
      <td class="td">${teamCell(z)}</td>
      <td class="td">${badge(z.status)}</td>
      <td class="td-mono td-right" style="color:${z.output > 0 ? '#22c55e' : 'var(--text-ghost)'}">${z.output > 0 ? z.output : '—'}</td>
      <td class="td-mono td-right" style="color:var(--text-dim)">${z.panels}</td>
      <td class="td-mono td-right" style="color:${z.efficiency >= 85 ? '#22c55e' : z.efficiency > 0 ? '#EF9F27' : 'var(--text-ghost)'}">${z.efficiency > 0 ? z.efficiency + '%' : '—'}</td>
      <td class="td-mono td-right" style="color:var(--text-dim)">${z.temp}</td>
      <td class="td" style="color:var(--text-faint)">${z.lastCheck}</td>
      <td class="td" style="color:var(--text-faint)">${z.notes || '—'}</td>
    </tr>`).join('');
}

export function renderUserTable(): void {
  const body = document.getElementById('u-tbody');
  if (!body) return;
  const zones = Object.values(state.zones);

  body.innerHTML = zones.map((z, i) => `
    <tr style="background:${i % 2 ? 'rgba(255,255,255,0.013)' : 'transparent'}">
      <td class="td-mono">${z.id}</td>
      <td class="td">${teamCell(z)}</td>
      <td class="td">${badge(z.status)}</td>
      <td class="td-mono td-right" style="color:${z.output > 0 ? '#94a3b8' : 'var(--text-ghost)'}">${z.output > 0 ? z.output : '—'}</td>
      <td class="td-mono td-right" style="color:${z.efficiency >= 85 ? '#22c55e' : z.efficiency > 0 ? '#EF9F27' : 'var(--text-ghost)'}">${z.efficiency > 0 ? z.efficiency + '%' : '—'}</td>
      <td class="td-mono td-right" style="color:var(--text-dim)">${z.temp}</td>
    </tr>`).join('');
}

export function renderTableCount(): void {
  const el = document.getElementById('tbl-count');
  if (el) el.textContent = `${Object.keys(state.zones).length} zones`;
}

export function renderAllTables(): void {
  renderSummaryTable();
  renderDetailTable();
  renderUserTable();
  renderTableCount();
}
