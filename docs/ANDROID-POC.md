# SolarTrack Beta — Android PoC

**v0.1.0-beta** — proof of concept only. Capacitor wraps the Vite app in a native Android shell; all zone data is demo/in-memory.

## Prerequisites

- Android Studio (includes JDK)
- Node.js 18+

## Run

```bash
cd frontend
npm install
npm run android:poc
```

In Android Studio: Gradle sync → select emulator/device → Run.

## Verify on device

1. SolarTrack UI loads (zone map, dark theme)
2. Toast: "SolarTrack · Android"
3. Admin: assign teams, place pins
4. Upload map: camera/gallery on Android; file picker on desktop
5. Background image appears on map

## Scripts

| Command | Description |
|---------|-------------|
| npm run dev | Browser dev server |
| npm run build | Build to dist/ |
| npm run cap:sync | Build + sync to android/ |
| npm run cap:open | Open Android Studio |
| npm run android:poc | build + sync + open |

## App ID

`com.solartrack.app` — display name **SolarTrack**

## Troubleshooting

- **JAVA_HOME**: install Android Studio
- **Blank screen**: run `npm run cap:sync` after frontend changes
- **Offline fonts**: PoC uses CDN for Tabler icons + Google Fonts (needs network once)
