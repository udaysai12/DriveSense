import { useEffect, useState } from "react";
import { FileSearch, RefreshCw, FileText } from "lucide-react";
import type { LargeFile } from "../../types";

interface LargeFilesProps {
  selectedDrivePath: string | null;
}

export function LargeFiles({ selectedDrivePath }: LargeFilesProps) {
  const [files, setFiles] = useState<LargeFile[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scanDrive = async (path: string) => {
    setLoading(true);
    setError(null);
    try {
      if (!window.electronAPI) throw new Error("electronAPI not available.");
      const result = await window.electronAPI.scanLargeFiles(path, 50); // Minimum 50MB
      setFiles(result);
    } catch (err: any) {
      setError(err.message || "Failed to scan large files.");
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
    const mb = bytes / (1024 * 1024);
    if (mb > 1024) return (mb / 1024).toFixed(2) + " GB";
    return mb.toFixed(2) + " MB";
  };

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary rounded-lg text-accent">
          <FileSearch className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-3xl font-bold text-textPrimary">Large Files</h2>
          <p className="text-textSecondary mt-1">
            {selectedDrivePath ? `Finding files >50MB on: ${selectedDrivePath}` : "Select a drive from the Overview tab to scan."}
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

      <div className="bg-surface rounded-xl border border-white/5 flex-1 flex flex-col overflow-hidden">
        {!selectedDrivePath ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <FileSearch className="w-16 h-16 text-textSecondary opacity-50 mb-4" />
            <h3 className="text-xl font-medium text-textSecondary mb-2">No Drive Selected</h3>
            <p className="text-sm text-textSecondary/70">Go to the Drives tab and select a drive to find large files.</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <RefreshCw className="w-12 h-12 text-accent animate-spin mb-4" />
            <h3 className="text-lg text-textPrimary">Scanning for Large Files...</h3>
            <p className="text-sm text-textSecondary">Searching for files larger than 50MB.</p>
          </div>
        ) : error ? (
          <div className="p-8">
            <div className="text-danger bg-danger/10 p-4 rounded-lg border border-danger/20">{error}</div>
          </div>
        ) : files.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <h3 className="text-lg text-textPrimary">No large files found.</h3>
          </div>
        ) : (
          <div className="overflow-auto w-full">
            <table className="w-full text-left border-collapse">
              <thead className="bg-primary/50 sticky top-0 backdrop-blur-md">
                <tr>
                  <th className="p-4 font-medium text-textSecondary border-b border-white/5">File Name</th>
                  <th className="p-4 font-medium text-textSecondary border-b border-white/5">Path</th>
                  <th className="p-4 font-medium text-textSecondary border-b border-white/5 w-32 text-right">Size</th>
                </tr>
              </thead>
              <tbody>
                {files.map((file, idx) => (
                  <tr key={idx} className="hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 group">
                    <td className="p-4 flex items-center gap-3">
                      <FileText className="w-5 h-5 text-accent opacity-70" />
                      <span className="font-medium truncate max-w-[200px]" title={file.name}>{file.name}</span>
                    </td>
                    <td className="p-4 text-sm text-textSecondary truncate max-w-[300px]" title={file.path}>
                      {file.path}
                    </td>
                    <td className="p-4 text-right font-medium text-warning">
                      {formatSize(file.size)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
