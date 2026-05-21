# SolarTrack Core Codebase Refactoring Plan (Vanilla TypeScript)

This document maps out the vanilla TypeScript core codebase implementation for SolarTrack, avoiding frameworks for maximum efficiency on Capacitor Android.

## 🎨 Design System: OLED High Contrast Tactical HUD
- **Background**: Solid black (`#000000`)
- **Primary Accent**: Neon Cyan/Teal (`#00ffcc`)
- **Alert Accent**: Neon Orange (`#ffaa00`) or Red (`#ff0055`)
- **Geometry**: Sharp 0px corners, thin high-contrast borders.

## Tasks & Files Modified

1. **`src/state.ts`**:
   - Manage blueprint upload history and solar zone database.
   - Unified `dispatch(action)` bus supporting map uploads, switches, and team assignments.
   - LocalStorage synchronization with smart image stripping to fit under the 5MB browser limit.
2. **`src/map.ts`**:
   - Leaflet.js map initialized exactly once using `L.CRS.Simple`.
   - Neon drawing stroke assets (`#00ffcc`) for zone polygons and indicators.
   - Clicking zones dispatches selections directly back to state.
3. **`src/ui.ts`**:
   - Asymmetric 3-column layout structure: Left sidebar (history stack + upload), Center viewport (map), Right panel (metrics grid + team selector).
4. **`src/main.ts`**:
   - App entry point, DOM event delegation mapping `data-action` back to the dispatch bus, and startup state hydration.

## Verification
- Compile and build validation via `npm run build`.
