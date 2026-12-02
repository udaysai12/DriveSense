import { useEffect, useState } from "react";

import { DriveCard } from "./DriveCard";
import type { DriveInfo } from "../../types";
import { RefreshCw } from "lucide-react";

interface DriveOverviewProps {
  onDriveSelect?: (path: string) => void;
}

export function DriveOverview({ onDriveSelect }: DriveOverviewProps) {
  const [drives, setDrives] = useState<DriveInfo[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDrives = async () => {
    setLoading(true);
    try {
      if (!window.electronAPI) {
        console.error("electronAPI is not available. Ensure you are running the app inside the Electron window, not a standard browser.");
        setDrives([]);
        return;
      }
      const result = await window.electronAPI.getDrives();
      setDrives(result);
    } catch (error) {
      console.error("Failed to fetch drives:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
  }, []);

  return (
    <div className="p-8 h-full overflow-y-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-textPrimary">Storage Overview</h2>
          <p className="text-textSecondary mt-1">Select a drive to analyze and clean up space</p>
        </div>
        
        <button 
          onClick={fetchDrives}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-surface hover:bg-surface/80 rounded-lg text-sm text-textPrimary border border-white/5 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="w-8 h-8 text-accent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {drives.map((drive, idx) => (
            <DriveCard 
              key={idx} 
              drive={drive} 
              onClick={() => onDriveSelect?.(drive.mount_point)} 
            />
          ))}
        </div>
      )}
    </div>
  );
}
