import fs from 'fs/promises';
import path from 'path';

export interface FileNode {
  name: string;
  size: number;
  type: 'file' | 'directory';
  path: string;
  children?: FileNode[];
}

export async function scanDirectory(
  targetPath: string, 
  currentDepth: number = 0, 
  maxDepth: number = 2
): Promise<FileNode> {
  const node: FileNode = {
    name: path.basename(targetPath) || targetPath,
    size: 0,
    type: 'directory',
    path: targetPath,
    children: []
  };

  try {
    const entries = await fs.readdir(targetPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(targetPath, entry.name);

      if (entry.isDirectory()) {
        if (currentDepth < maxDepth) {
          try {
            const childNode = await scanDirectory(fullPath, currentDepth + 1, maxDepth);
            node.children!.push(childNode);
            node.size += childNode.size;
          } catch (err) {
            // Skip inaccessible directories
          }
        } else {
          // If max depth reached, we can't accurately get the size without scanning further,
          // but for performance, we might just leave it at 0 or do a fast shallow stat.
          // For now, we skip deep sizes to keep it fast, or we could just add a marker.
        }
      } else if (entry.isFile()) {
        try {
          const stats = await fs.stat(fullPath);
          node.children!.push({
            name: entry.name,
            size: stats.size,
            type: 'file',
            path: fullPath
          });
          node.size += stats.size;
        } catch (err) {
          // Skip inaccessible files
        }
      }
    }
    
    // Sort children by size descending
    node.children!.sort((a, b) => b.size - a.size);
    
    // Keep only top 20 children for visualization performance
    if (node.children!.length > 20) {
      const topChildren = node.children!.slice(0, 20);
      const remainingSize = node.children!.slice(20).reduce((acc, curr) => acc + curr.size, 0);
      
      if (remainingSize > 0) {
        topChildren.push({
          name: 'Other files',
          size: remainingSize,
          type: 'file',
          path: 'other'
        });
      }
      node.children = topChildren;
    }

  } catch (error) {
    // Directory is likely protected or unreadable
    // console.warn(`Skipping unreadable directory: ${targetPath}`);
  }

  return node;
}

export interface LargeFile {
  name: string;
  path: string;
  size: number;
}

export async function scanLargeFiles(
  targetPath: string, 
  minSizeMB: number = 50,
  maxFiles: number = 50
): Promise<LargeFile[]> {
  const largeFiles: LargeFile[] = [];
  const minSizeBytes = minSizeMB * 1024 * 1024;

  async function traverse(currentPath: string, depth: number, maxDepth: number) {
    if (depth > maxDepth) return;
    if (largeFiles.length >= maxFiles * 2) return; // Keep a buffer for sorting

    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        
        if (entry.isDirectory()) {
          await traverse(fullPath, depth + 1, maxDepth);
        } else if (entry.isFile()) {
          try {
            const stats = await fs.stat(fullPath);
            if (stats.size >= minSizeBytes) {
              largeFiles.push({
                name: entry.name,
                path: fullPath,
                size: stats.size
              });
            }
          } catch (err) {
            // Ignore stat errors (permissions, etc)
          }
        }
      }
    } catch (err) {
      // Ignore read errors
    }
  }

  await traverse(targetPath, 0, 4); // limit depth to 4 for performance

  // Sort by size descending and return top N
  return largeFiles.sort((a, b) => b.size - a.size).slice(0, maxFiles);
}

import crypto from 'crypto';
import os from 'os';

export type CacheCategory = 'System Temp' | 'App Cache' | 'Gradle Cache';

export interface CacheItem {
  name: string;
  path: string;
  size: number;
  category: CacheCategory;
  itemType?: 'file' | 'directory';
}

async function getDirectorySize(rootPath: string): Promise<number> {
  let totalSize = 0;
  const stack = [rootPath];

  while (stack.length > 0) {
    const currentDir = stack.pop()!;
    try {
      const entries = await fs.readdir(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isSymbolicLink()) continue;
        const fullPath = path.join(currentDir, entry.name);
        if (entry.isDirectory()) {
          stack.push(fullPath);
        } else if (entry.isFile()) {
          try {
            const stats = await fs.stat(fullPath);
            totalSize += stats.size;
          } catch {
            // Skip inaccessible files
          }
        }
      }
    } catch {
      // Skip inaccessible directories
    }
  }

  return totalSize;
}

async function collectSubEntries(
  baseDir: string,
  labelPrefix: string
): Promise<CacheItem[]> {
  try {
    const entries = await fs.readdir(baseDir, { withFileTypes: true });
    const results = await Promise.all(
      entries.map(async (entry): Promise<CacheItem | null> => {
        if (entry.isSymbolicLink()) return null;
        const fullPath = path.join(baseDir, entry.name);
        try {
          const isDir = entry.isDirectory();
          const size = isDir
            ? await getDirectorySize(fullPath)
            : (await fs.stat(fullPath)).size;
          if (size <= 0) return null;
          return {
            name: `${labelPrefix}/${entry.name}`,
            path: fullPath,
            size,
            category: 'Gradle Cache',
            itemType: isDir ? 'directory' : 'file',
          };
        } catch {
          return null;
        }
      })
    );
    return results.filter((item): item is CacheItem => item !== null);
  } catch {
    return [];
  }
}

export async function scanGradleCache(): Promise<CacheItem[]> {
  const gradleHome = process.env.GRADLE_USER_HOME || path.join(os.homedir(), '.gradle');

  try {
    await fs.access(gradleHome);
  } catch {
    return [];
  }

  const standaloneDirs = [
    'daemon',
    'native',
    '.tmp',
    'kotlin-profile',
    'notifications',
    'undefined-build',
    'android',
  ];

  const [cachesItems, wrapperDistItems, standaloneItems] = await Promise.all([
    collectSubEntries(path.join(gradleHome, 'caches'), 'caches'),
    collectSubEntries(path.join(gradleHome, 'wrapper', 'dists'), 'wrapper/dists'),
    Promise.all(
      standaloneDirs.map(async (dirName): Promise<CacheItem | null> => {
        const fullPath = path.join(gradleHome, dirName);
        try {
          const stats = await fs.stat(fullPath);
          if (!stats.isDirectory()) return null;
          const size = await getDirectorySize(fullPath);
          if (size <= 0) return null;
          return {
            name: dirName,
            path: fullPath,
            size,
            category: 'Gradle Cache',
            itemType: 'directory',
          };
        } catch {
          return null;
        }
      })
    ),
  ]);

  return [
    ...cachesItems,
    ...wrapperDistItems,
    ...standaloneItems.filter((item): item is CacheItem => item !== null),
  ].sort((a, b) => b.size - a.size);
}

export async function scanCache(): Promise<CacheItem[]> {
  const items: CacheItem[] = [];
  const seenDirs = new Set<string>();
  const rawTempPaths = [
    { path: os.tmpdir(), category: 'System Temp' as const },
    { path: path.join(os.homedir(), 'AppData', 'Local', 'Temp'), category: 'App Cache' as const }
  ];

  for (const { path: dirPath, category } of rawTempPaths) {
    const normalized = process.platform === 'win32'
      ? path.resolve(dirPath).toLowerCase()
      : path.resolve(dirPath);
    if (seenDirs.has(normalized)) continue;
    seenDirs.add(normalized);

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isFile()) {
          try {
            const fullPath = path.join(dirPath, entry.name);
            const stats = await fs.stat(fullPath);
            items.push({
              name: entry.name,
              path: fullPath,
              size: stats.size,
              category,
              itemType: 'file'
            });
          } catch (e) {}
        }
      }
    } catch (e) {}
  }

  const gradleItems = await scanGradleCache();
  items.push(...gradleItems);

  return items.sort((a, b) => b.size - a.size);
}

export interface DuplicateGroup {
  hash: string;
  size: number;
  files: string[];
}

export async function scanDuplicates(targetPath: string): Promise<DuplicateGroup[]> {
  const sizeMap = new Map<number, string[]>();
  
  async function traverse(currentPath: string, depth: number) {
    if (depth > 4) return;
    try {
      const entries = await fs.readdir(currentPath, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(currentPath, entry.name);
        if (entry.isDirectory()) {
          await traverse(fullPath, depth + 1);
        } else if (entry.isFile()) {
          try {
            const stats = await fs.stat(fullPath);
            if (stats.size > 1024 * 1024) { // Only care about files > 1MB
              const existing = sizeMap.get(stats.size) || [];
              existing.push(fullPath);
              sizeMap.set(stats.size, existing);
            }
          } catch (e) {}
        }
      }
    } catch (e) {}
  }

  await traverse(targetPath, 0);

  // Find files with exact same sizes (potential duplicates)
  const potentialDupes = Array.from(sizeMap.entries()).filter(([_, files]) => files.length > 1);
  const result: DuplicateGroup[] = [];

  // Hash potential duplicates to confirm
  for (const [size, files] of potentialDupes) {
    const hashMap = new Map<string, string[]>();
    for (const file of files) {
      try {
        // Fast hash of first 1MB
        const fd = await fs.open(file, 'r');
        const buffer = Buffer.alloc(Math.min(size, 1024 * 1024));
        await fd.read(buffer, 0, buffer.length, 0);
        await fd.close();
        
        const hash = crypto.createHash('md5').update(buffer).digest('hex');
        const existing = hashMap.get(hash) || [];
        existing.push(file);
        hashMap.set(hash, existing);
      } catch (e) {}
    }
    
    for (const [hash, confirmedFiles] of hashMap.entries()) {
      if (confirmedFiles.length > 1) {
        result.push({ hash, size, files: confirmedFiles });
      }
    }
  }

  return result.sort((a, b) => b.size - a.size);
}
