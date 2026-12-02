export interface DriveInfo {
  name: string;
  mount_point: string;
  total_space: number;
  available_space: number;
  file_system: string;
  drive_type: string;
}

export interface FileNode {
  name: string;
  size: number;
  type: 'file' | 'directory';
  path: string;
  children?: FileNode[];
}

export interface LargeFile {
  name: string;
  path: string;
  size: number;
}

export type CacheCategory = 'System Temp' | 'App Cache' | 'Gradle Cache';

export interface CacheItem {
  name: string;
  path: string;
  size: number;
  category: CacheCategory;
  itemType?: 'file' | 'directory';
}

export interface DuplicateGroup {
  hash: string;
  size: number;
  files: string[];
}

declare global {
  interface Window {
    electronAPI: {
      getDrives: () => Promise<DriveInfo[]>;
      scanDirectory: (path: string) => Promise<FileNode>;
      scanLargeFiles: (path: string, minSizeMB?: number) => Promise<LargeFile[]>;
      scanCache: () => Promise<CacheItem[]>;
      scanGradleCache: () => Promise<CacheItem[]>;
      scanDuplicates: (path: string) => Promise<DuplicateGroup[]>;
      trashFile: (path: string) => Promise<{ success: boolean; error?: string }>;
      deleteGradlePath: (path: string) => Promise<{ success: boolean; error?: string }>;
    };
  }
}
