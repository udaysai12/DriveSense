# DriveSense

A desktop storage analyzer and cleaner built with **Electron**, **React**, **TypeScript**, and **Vite**.

## Features

- **Drives Overview** — Inspect mounted drives, capacity usage, file system, and drive type (uses `.NET System.IO.DriveInfo` via PowerShell on Windows and `node-disk-info` on other platforms).
- **Storage Visualization** — Interactive treemap breakdown of directories and files on a selected drive.
- **Large Files** — Scan a drive for files larger than 50 MB, sorted by size.
- **Duplicate Finder** — Detect duplicate files (> 1 MB) using file size grouping and MD5 hashing, and move selected copies to the Recycle Bin.
- **Cache & Junk Cleaner** — Scan temporary folders and Gradle caches with category filtering (`All`, `Gradle Cache`, `System Temp`, `App Cache`) and Recycle Bin cleanup.
- **Gradle Cache Tab** — Dedicated view for `$GRADLE_USER_HOME` / `~/.gradle` (`caches/*`, `wrapper/dists/*`, `daemon`, `native`, `.tmp`, `kotlin-profile`, `notifications`, `undefined-build`, `android`) with **Move to Recycle Bin** and guarded **Delete Permanently** options.
- **Real-Time Monitor** — Live disk usage chart polling drive space every 5 seconds.
- **Upcoming Modules** — Placeholder views for **Chat**, **History**, and **Settings**.

## Tech Stack

- **Desktop Shell:** Electron (`vite-plugin-electron`)
- **Frontend:** React 19, TypeScript, Tailwind CSS
- **Charts & Icons:** Recharts, Lucide React
- **Tooling:** Vite, Oxlint

## Getting Started

### Prerequisites

- Node.js (with npm)

### Install Dependencies

```bash
npm install
```

### Run in Development

```bash
npm run dev
```

> **Note:** If you launch from an Electron-based IDE terminal where `ELECTRON_RUN_AS_NODE=1` is set in the environment, clear it first so Electron starts with its desktop APIs:
>
> ```powershell
> Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue; npm run dev
> ```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server and launch Electron |
| `npm run build` | Type-check (`tsc -b`) and build production bundles |
| `npm run lint` | Run `oxlint` across the codebase |
| `npm run preview` | Preview the built frontend with Vite |

## Project Structure

```text
├── electron/
│   ├── main.ts        # Electron BrowserWindow & IPC handlers
│   ├── preload.ts     # Context-isolated window.electronAPI bridge
│   ├── drives.ts      # Cross-platform drive discovery
│   └── scanner.ts     # Directory, large file, duplicate, temp & Gradle cache scanners
├── src/
│   ├── components/
│   │   ├── drives/        # Drive overview and cards
│   │   ├── visualization/ # Treemap storage visualization
│   │   ├── large-files/   # Large file scanner UI
│   │   ├── duplicates/    # Duplicate file finder UI
│   │   ├── cleaner/       # Cache & junk cleaner UI
│   │   ├── gradle/        # Dedicated Gradle cache manager UI
│   │   ├── monitor/       # Live disk usage chart
│   │   └── layout/        # Sidebar and topbar
│   ├── types/             # Shared TypeScript interfaces & IPC types
│   └── App.tsx            # Main application shell and tab routing
└── vite.config.ts
```
