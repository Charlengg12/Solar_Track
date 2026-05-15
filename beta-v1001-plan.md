# SolarTrack Beta v1001 Implementation Plan

## Phase 1: Frontend OpenStreetMap (Leaflet) Integration
- **Dependency:** Install `leaflet` and `@types/leaflet`.
- **Refactor `map.ts`:** 
  - Remove the static SVG DOM map implementation.
  - Initialize a Leaflet map instance centered on a default coordinate (or inferred coordinate).
  - Add OpenStreetMap standard tiles as the base layer.
- **Data Adaptation:** 
  - Convert `AreaPin` `x`/`y` properties to `lat`/`lng` coordinates to ensure they render correctly on the Leaflet map as Markers or Polygons.
  
## Phase 2: Backend SQLite Database
- **Backend Setup:** Create a lightweight Node.js (Express or Fastify) server in the `backend/` directory.
- **Dependency:** Install `sqlite3`, `knex` (or raw `better-sqlite3`), and `cors`.
- **Schema:** 
  - Create `teams` table.
  - Create `zones` and `pins` tables.
- **API Endpoints:** 
  - `GET /api/state` (hydrate the frontend on load).
  - `POST /api/pins` (create new pins).
  - `PUT /api/teams/:id` (update team names).
- **Frontend Sync:** Modify `frontend/src/state.ts` to fetch from and dispatch updates to the backend API instead of solely mutating local variables.

## Phase 3: Automated OCR Map Alignment
- **OCR Enhancement:** Update `frontend/src/ocr.ts` to extract geospatial hints (like written Lat/Lng, scale references, or specific intersection names) from the PDF text.
- **ImageOverlay:** Use Leaflet's `L.imageOverlay`.
- **Automated Bounds:** When OCR completes, calculate the bounding box (`LatLngBounds`) based on the extracted coordinates to automatically scale and overlay the PDF exactly where it belongs in the real world.

## Verification
- Test Leaflet touch interactions and zoom.
- Ensure the Node server can start cleanly and write to a `.db` file.
- Verify OCR successfully anchors a sample map without manual dragging.
