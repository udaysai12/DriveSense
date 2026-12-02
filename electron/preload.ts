import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  getDrives: () => ipcRenderer.invoke('get-drives'),
  scanDirectory: (path: string) => ipcRenderer.invoke('scan-directory', path),
  scanLargeFiles: (path: string, minSizeMB?: number) => ipcRenderer.invoke('scan-large-files', path, minSizeMB),
  scanCache: () => ipcRenderer.invoke('scan-cache'),
  scanGradleCache: () => ipcRenderer.invoke('scan-gradle-cache'),
  scanDuplicates: (path: string) => ipcRenderer.invoke('scan-duplicates', path),
  trashFile: (path: string) => ipcRenderer.invoke('trash-file', path),
  deleteGradlePath: (path: string) => ipcRenderer.invoke('delete-gradle-path', path)
});
