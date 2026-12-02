import { execFile } from 'child_process';
import { promisify } from 'util';
import { getDiskInfo } from 'node-disk-info';

const execFileAsync = promisify(execFile);

export interface DriveInfo {
  name: string;
  mount_point: string;
  total_space: number;
  available_space: number;
  file_system: string;
  drive_type: string;
}

interface RawWinDrive {
  Name: string;
  VolumeLabel?: string;
  DriveFormat?: string;
  DriveType?: number | string;
  TotalSize: number;
  AvailableFreeSpace: number;
}

const WIN_DRIVE_TYPES: Record<number, string> = {
  0: 'Unknown',
  1: 'No Root',
  2: 'Removable',
  3: 'Fixed',
  4: 'Network',
  5: 'CD-ROM',
  6: 'RAM Disk',
};

function formatWinDriveType(driveType: number | string | undefined): string {
  if (typeof driveType === 'number') {
    return WIN_DRIVE_TYPES[driveType] ?? 'Drive';
  }
  return driveType ? String(driveType) : 'Drive';
}

async function fetchWindowsDrives(): Promise<DriveInfo[]> {
  const psCommand =
    '@([System.IO.DriveInfo]::GetDrives() | Where-Object IsReady | Select-Object Name, VolumeLabel, DriveFormat, DriveType, TotalSize, AvailableFreeSpace) | ConvertTo-Json -Compress';

  const { stdout } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-NonInteractive', '-Command', psCommand],
    { timeout: 10000 }
  );

  const trimmed = stdout.trim();
  if (!trimmed) return [];

  const parsed: RawWinDrive | RawWinDrive[] = JSON.parse(trimmed);
  const drives = Array.isArray(parsed) ? parsed : [parsed];

  return drives
    .filter((d) => d.TotalSize > 0)
    .map((d) => {
      const letter = d.Name.replace(/\\+$/, '');
      const label = d.VolumeLabel?.trim();
      return {
        name: label ? `${label} (${letter})` : `Local Disk (${letter})`,
        mount_point: d.Name,
        total_space: Number(d.TotalSize) || 0,
        available_space: Number(d.AvailableFreeSpace) || 0,
        file_system: d.DriveFormat || 'Unknown',
        drive_type: formatWinDriveType(d.DriveType),
      };
    });
}

export async function fetchDrives(): Promise<DriveInfo[]> {
  try {
    if (process.platform === 'win32') {
      return await fetchWindowsDrives();
    }

    const disks = await getDiskInfo();
    return disks.map((disk) => ({
      name: disk.mounted,
      mount_point: disk.mounted,
      total_space: disk.blocks,
      available_space: disk.available,
      file_system: disk.filesystem,
      drive_type: 'HDD/SSD',
    }));
  } catch (e) {
    console.error("Failed to fetch drives:", e);
    return [];
  }
}
