import { HardDrive } from "lucide-react";
import type { DriveInfo } from "../../types";

interface DriveCardProps {
  drive: DriveInfo;
  onClick?: () => void;
}

export function DriveCard({ drive, onClick }: DriveCardProps) {
  const formatSize = (bytes: number) => {
    const gb = bytes / (1024 * 1024 * 1024);
    return `${gb.toFixed(1)} GB`;
  };

  const usedSpace = drive.total_space - drive.available_space;
  const usedPercent = (usedSpace / drive.total_space) * 100;

  let progressColor = "bg-green-500";
  if (usedPercent > 90) progressColor = "bg-danger";
  else if (usedPercent > 70) progressColor = "bg-warning";

  return (
    <div 
      onClick={onClick}
      className="bg-surface rounded-xl p-5 border border-white/5 shadow-lg shadow-black/10 hover:border-accent/30 transition-colors group cursor-pointer relative overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-full blur-3xl -mr-10 -mt-10 group-hover:bg-accent/10 transition-colors"></div>
      
      <div className="flex items-start justify-between relative">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-primary rounded-lg text-accent">
            <HardDrive className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-semibold text-lg">{drive.name || "Local Disk"}</h3>
            <p className="text-textSecondary text-sm">{drive.mount_point}</p>
          </div>
        </div>
        <div className="text-right">
          <span className="text-xs font-medium px-2 py-1 bg-white/5 rounded-md text-textSecondary uppercase">
            {drive.drive_type} • {drive.file_system}
          </span>
        </div>
      </div>

      <div className="mt-6 relative">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-textPrimary font-medium">{formatSize(usedSpace)} used</span>
          <span className="text-textSecondary">{formatSize(drive.total_space)} total</span>
        </div>
        
        <div className="h-2 w-full bg-primary rounded-full overflow-hidden">
          <div 
            className={`h-full rounded-full ${progressColor} transition-all duration-1000 ease-out`}
            style={{ width: `${Math.max(usedPercent, 2)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
