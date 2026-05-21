# SolarTrack — Interactive Solar Panel Management App

> **Release stage: Beta (proof of concept)** — v0.1.0-beta  
> Demo UI with in-memory data. No backend, OCR, or persistence yet. Not intended for production field use.

## Current Status (May 2026)

| Area | Status |
|------|--------|
| **Frontend (web)** | Mockup ported to Vite + TypeScript; admin/user map, teams, pins, tables |
| **Android PoC** | Capacitor `com.solartrack.app`, `android/` project, native camera upload |
| **Backend API** | Dependencies only — no server code yet |
| **Database / OCR** | Not started |

**Verified:** `npm run build`, `npx cap sync android` — see [ANDROID-POC.md](./ANDROID-POC.md)

## Overview

Transform the HTML mockup into a production solar panel management app: map alignment, OCR from site plans, team assignments — Android tablets + desktop browser via Capacitor.

## Success Criteria

- [~] Site plan upload with alignment (basic overlay only)
- [ ] OCR auto-populate zones
- [x] Admin: teams, pins, zones (client-side)
- [x] User read-only view
- [ ] PostgreSQL persistence
- [ ] Upload history
- [~] Android APK (toolchain ready)
- [x] Desktop browser

## File Structure (actual)

```
frontend/
  capacitor.config.ts, vite.config.ts, android/
  src/main.ts, ui.ts, map.ts, table.ts, state.ts, data.ts, native.ts, style.css
backend/   # package.json + empty src/ skeleton
```

## Tasks

| ID | Task | Status |
|----|------|--------|
| T0 | Android PoC (Capacitor + camera) | done |
| T1 | Scaffold frontend | done |
| T2 | Scaffold backend | partial |
| T3 | Database | pending |
| T4–7 | Backend APIs | pending |
| T8 | Port mockup | done |
| T9–12 | API, alignment, OCR UI, history | pending |
| T13 | Capacitor setup | done |
| T14 | Android emulator test | partial |
| T15–16 | Security, tests | pending |

Full schema, stack diagram, and original task details are in git history / prior revisions.

## Next priority after PoC

1. Backend `server.ts` + `GET /health` + migrations (T2–T3)
2. Frontend API client + JWT login (T9)
3. OCR pipeline (T7, T11)
