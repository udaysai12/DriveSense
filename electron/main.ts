import { app, BrowserWindow, ipcMain, shell } from 'electron';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { fetchDrives } from './drives.js'; // Note .js extension for compilation
import { scanDirectory, scanLargeFiles, scanCache, scanGradleCache, scanDuplicates } from './scanner.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: "DriveSense",
    webPreferences: {
      preload: path.join(app.getAppPath(), 'dist-electron', 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
    // mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  ipcMain.handle('get-drives', async () => {
    return await fetchDrives();
  });

  ipcMain.handle('scan-directory', async (_, targetPath: string) => {
    return await scanDirectory(targetPath);
  });

  ipcMain.handle('scan-large-files', async (_, targetPath: string, minSizeMB?: number) => {
    return await scanLargeFiles(targetPath, minSizeMB);
  });

  ipcMain.handle('scan-cache', async () => {
    return await scanCache();
  });

  ipcMain.handle('scan-gradle-cache', async () => {
    return await scanGradleCache();
  });

  ipcMain.handle('scan-duplicates', async (_, targetPath: string) => {
    return await scanDuplicates(targetPath);
  });

  ipcMain.handle('trash-file', async (_, targetPath: string) => {
    try {
      await shell.trashItem(targetPath);
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('delete-gradle-path', async (_, targetPath: string) => {
    try {
      const gradleHome = path.resolve(
        process.env.GRADLE_USER_HOME || path.join(os.homedir(), '.gradle')
      );
      const resolved = path.resolve(targetPath);
      const isChild =
        process.platform === 'win32'
          ? resolved.toLowerCase().startsWith(gradleHome.toLowerCase() + path.sep)
          : resolved.startsWith(gradleHome + path.sep);

      if (!isChild) {
        return { success: false, error: 'Refused to delete path outside Gradle home.' };
      }

      await fs.rm(resolved, { recursive: true, force: true });
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
