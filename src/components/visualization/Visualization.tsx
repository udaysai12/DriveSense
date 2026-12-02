import { useEffect, useState } from "react";
import { PieChart, RefreshCw, Folder } from "lucide-react";
import { Treemap, ResponsiveContainer, Tooltip } from "recharts";
import type { FileNode } from "../../types";

interface VisualizationProps {
  selectedDrivePath: string | null;
}

export function Visualization({ selectedDrivePath }: VisualizationProps) {
  const [data, setData] = useState<FileNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scanDrive = async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      if (!window.electronAPI) {
        throw new Error("electronAPI not available. Are you in a browser?");
      }
      const result = await window.electronAPI.scanDirectory(path);
      setData(result);
    } catch (err: any) {
      setError(err.message || "Failed to scan directory.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDrivePath) {
      scanDrive(selectedDrivePath);
    }
  }, [selectedDrivePath]);

  const formatSize = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const node = payload[0].payload;
      return (
        <div className="bg-surface border border-white/10 p-3 rounded-lg shadow-xl shadow-black/50">
          <p className="font-semibold text-textPrimary">{node.name}</p>
          <p className="text-sm text-textSecondary">{formatSize(node.value)}</p>
          {node.type === "directory" && (
            <p className="text-xs text-accent mt-1 flex items-center gap-1">
              <Folder className="w-3 h-3" /> Directory
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary rounded-lg text-accent">
          <PieChart className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-3xl font-bold text-textPrimary">Storage Visualization</h2>
          <p className="text-textSecondary mt-1">
            {selectedDrivePath ? `Analyzing: ${selectedDrivePath}` : "Select a drive from the Overview tab to scan."}
          </p>
        </div>
        {selectedDrivePath && (
          <button 
            onClick={() => scanDrive(selectedDrivePath)}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2 bg-surface hover:bg-surface/80 rounded-lg text-sm border border-white/5 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Rescan
          </button>
        )}
      </div>

      <div className="bg-surface rounded-xl p-6 border border-white/5 flex-1 flex flex-col items-center justify-center min-h-[400px]">
        {!selectedDrivePath ? (
          <div className="text-center">
            <PieChart className="w-16 h-16 text-textSecondary opacity-50 mb-4 mx-auto" />
            <h3 className="text-xl font-medium text-textSecondary mb-2">No Drive Selected</h3>
            <p className="text-sm text-textSecondary/70">Go to the Drives tab and select a drive to analyze its contents.</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center">
            <RefreshCw className="w-12 h-12 text-accent animate-spin mb-4" />
            <h3 className="text-lg text-textPrimary">Scanning Directory Structure...</h3>
            <p className="text-sm text-textSecondary">This may take a few moments depending on drive size.</p>
          </div>
        ) : error ? (
          <div className="text-danger bg-danger/10 p-4 rounded-lg border border-danger/20">
            {error}
          </div>
        ) : data && data.children ? (
          <div className="w-full h-full min-h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <Treemap
                data={data.children as any}
                dataKey="size"
                aspectRatio={4 / 3}
                stroke="#14263F" // bg-primary for borders
                fill="#3C2739"   // surface for tiles
              >
                <Tooltip content={<CustomTooltip />} />
              </Treemap>
            </ResponsiveContainer>
          </div>
        ) : null}
      </div>
    </div>
  );
}
