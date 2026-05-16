import type { Team, Zone, AreaPin, ZoneStatus } from './types';

export const ROWS = 'ABCD';
export const COLS = '12345';

export const teams: Team[] = [
  {
    id: 'alpha',
    name: 'ALPHA',
    color: '#3b82f6',
    bg: '#111e35',
    dot: '#60a5fa',
    leader: 'Bato Dela Rosa',
    members: ['David', 'Saul', 'John', 'Seth'],
  },
  { id: 'beta', name: 'Beta', color: '#22c55e', bg: '#0f2218', dot: '#4ade80' },
  { id: 'gamma', name: 'Gamma', color: '#EF9F27', bg: '#261a06', dot: '#fbbf24' },
  { id: 'delta', name: 'Delta', color: '#a855f7', bg: '#1e1232', dot: '#c084fc' },
];

/** Default field values for new area pins (ALPHA deployment) */
export const areaPinTemplate = {
  teamName: 'ALPHA',
  teamLeader: 'Bato Dela Rosa',
  members: ['David', 'Saul', 'John', 'Seth'],
  totalTables: 25,
  tablesL: 20,
  tablesS: 5,
};

export const statusColors: Record<string, { fill: string; stroke: string }> = {
  active: { fill: '#1a3a28', stroke: '#22c55e' },
  assigned: { fill: '#1a2540', stroke: '#3b82f6' },
  maintenance: { fill: '#2a1a05', stroke: '#EF9F27' },
  offline: { fill: '#2a1010', stroke: '#ef4444' },
  unassigned: { fill: '#191f30', stroke: '#2d3a50' },
};

export const areaPinColor = '#EF9F27';

export const landmarks = [
  { id: 'gate', name: 'Main Gate', lat: 35.305, lng: -119.015 },
  { id: 'substation', name: 'Substation A', lat: 35.315, lng: -119.005 },
  { id: 'office', name: 'Site Office', lat: 35.300, lng: -119.020 }
];

type RawZone = [string | null, string, number, number, number, string, string];

const rawData: Record<string, RawZone> = {
  A1: ['alpha', 'active', 145, 94, 42, '2h ago', 'Optimal'],
  A2: ['beta', 'active', 138, 91, 43, '1h ago', ''],
  A3: ['gamma', 'maintenance', 72, 48, 51, '5h ago', 'Panel cleaning'],
  A4: ['alpha', 'active', 150, 97, 41, '30m ago', 'Peak output'],
  A5: [null, 'unassigned', 0, 0, 44, '—', ''],
  B1: ['beta', 'active', 141, 92, 43, '2h ago', ''],
  B2: ['delta', 'assigned', 129, 86, 45, '3h ago', ''],
  B3: ['gamma', 'offline', 0, 0, 47, '8h ago', 'Inverter fault'],
  B4: ['alpha', 'active', 148, 96, 42, '1h ago', ''],
  B5: ['beta', 'active', 135, 89, 44, '2h ago', ''],
  C1: ['delta', 'active', 143, 93, 43, '1h ago', ''],
  C2: [null, 'unassigned', 0, 0, 45, '—', ''],
  C3: ['alpha', 'assigned', 128, 85, 46, '4h ago', ''],
  C4: ['gamma', 'maintenance', 65, 43, 53, '6h ago', 'Wiring check'],
  C5: ['beta', 'active', 140, 92, 43, '1h ago', ''],
  D1: ['alpha', 'active', 147, 95, 42, '30m ago', 'Optimal'],
  D2: ['delta', 'offline', 0, 0, 49, '12h ago', 'Grid fault'],
  D3: ['beta', 'active', 136, 90, 44, '2h ago', ''],
  D4: [null, 'unassigned', 0, 0, 45, '—', ''],
  D5: ['gamma', 'active', 142, 93, 43, '1h ago', ''],
};

export function createInitialZones(): Record<string, Zone> {
  const zones: Record<string, Zone> = {};
  for (const row of ROWS) {
    for (const col of COLS) {
      const id = row + col;
      const d = rawData[id];
      zones[id] = {
        id, team: d[0], status: d[1] as ZoneStatus,
        output: d[2], efficiency: d[3], temp: d[4],
        lastCheck: d[5], notes: d[6], panels: 48,
      };
    }
  }
  return zones;
}

export function createAreaPin(area: number, x: number, y: number): AreaPin {
  return {
    id: `area-${area}-${Date.now()}`,
    x,
    y,
    area,
    ...areaPinTemplate,
  };
}

export function createInitialPins(): AreaPin[] {
  return [
    createAreaPin(1, 270, 140),
  ];
}

export function getTeam(id: string | null): Team | null {
  return teams.find(t => t.id === id) || null;
}

export function getNextAreaNumber(pins: AreaPin[]): number {
  if (pins.length === 0) return 1;
  return Math.max(...pins.map(p => p.area)) + 1;
}
