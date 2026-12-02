import { useEffect, useState } from "react";
import { Copy, RefreshCw, Trash2, CheckCircle2, FileText } from "lucide-react";
import type { DuplicateGroup } from "../../types";

interface DuplicatesProps {
  selectedDrivePath: string | null;
}

export function Duplicates({ selectedDrivePath }: DuplicatesProps) {
  const [groups, setGroups] = useState<DuplicateGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Keep track of which files are selected for deletion
  const [selectedForDeletion, setSelectedForDeletion] = useState<Set<string>>(new Set());
  const [cleanedCount, setCleanedCount] = useState(0);

  const scanDuplicates = async (path: string) => {
    setLoading(true);
    setError(null);
    setSelectedForDeletion(new Set());
    setCleanedCount(0);
    try {
      if (!window.electronAPI) throw new Error("electronAPI not available.");
      const result = await window.electronAPI.scanDuplicates(path);
      setGroups(result);
      
      // Auto-select all but the FIRST file in each group for deletion
      const toDelete = new Set<string>();
      result.forEach(group => {
        for (let i = 1; i < group.files.length; i++) {
          toDelete.add(group.files[i]);
        }
      });
      setSelectedForDeletion(toDelete);
      
    } catch (err: any) {
      setError(err.message || "Failed to scan for duplicates.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDrivePath) {
      scanDuplicates(selectedDrivePath);
    }
  }, [selectedDrivePath]);

  const toggleSelection = (path: string) => {
    const next = new Set(selectedForDeletion);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    setSelectedForDeletion(next);
  };

  const handleClean = async () => {
    if (selectedForDeletion.size === 0) return;
    setCleaning(true);
    let successCount = 0;

    for (const path of Array.from(selectedForDeletion)) {
      try {
        const res = await window.electronAPI.trashFile(path);
        if (res.success) successCount++;
      } catch (e) {}
    }

    setCleanedCount(successCount);
    setCleaning(false);
    if (selectedDrivePath) scanDuplicates(selectedDrivePath);
  };

  const formatSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    if (mb > 1024) return (mb / 1024).toFixed(2) + " GB";
    return mb.toFixed(2) + " MB";
  };

  const totalWastedSize = groups.reduce((acc, curr) => acc + (curr.size * (curr.files.length - 1)), 0);
  
  const selectedWastedSize = Array.from(selectedForDeletion).reduce((acc, path) => {
    const group = groups.find(g => g.files.includes(path));
    return acc + (group ? group.size : 0);
  }, 0);

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary rounded-lg text-accent">
          <Copy className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-3xl font-bold text-textPrimary">Duplicate Finder</h2>
          <p className="text-textSecondary mt-1">
            {selectedDrivePath ? `Scanning for duplicates on: ${selectedDrivePath}` : "Select a drive from the Overview tab to scan."}
          </p>
        </div>
        {selectedDrivePath && (
          <button 
            onClick={() => scanDuplicates(selectedDrivePath)}
            disabled={loading || cleaning}
            className="flex items-center gap-2 px-4 py-2 bg-surface hover:bg-surface/80 rounded-lg text-sm border border-white/5 disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${(loading || cleaning) ? "animate-spin" : ""}`} />
            Scan Again
          </button>
        )}
      </div>

      <div className="bg-surface rounded-xl border border-white/5 flex-1 flex flex-col overflow-hidden">
        {!selectedDrivePath ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <Copy className="w-16 h-16 text-textSecondary opacity-50 mb-4" />
            <h3 className="text-xl font-medium text-textSecondary mb-2">No Drive Selected</h3>
            <p className="text-sm text-textSecondary/70">Go to the Drives tab and select a drive to find duplicate files.</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <RefreshCw className="w-12 h-12 text-accent animate-spin mb-4" />
            <h3 className="text-lg text-textPrimary">Analyzing Files...</h3>
            <p className="text-sm text-textSecondary">Comparing file sizes and generating hashes. This may take a while.</p>
          </div>
        ) : error ? (
          <div className="p-8">
            <div className="text-danger bg-danger/10 p-4 rounded-lg border border-danger/20">{error}</div>
          </div>
        ) : groups.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            {cleanedCount > 0 ? (
              <>
                <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
                <h3 className="text-xl font-medium text-textPrimary mb-2">Duplicates Removed!</h3>
                <p className="text-textSecondary">Successfully moved {cleanedCount} duplicate files to the Recycle Bin.</p>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-16 h-16 text-green-500 opacity-50 mb-4" />
                <h3 className="text-xl font-medium text-textPrimary mb-2">No Duplicates Found</h3>
                <p className="text-textSecondary">We couldn't find any identical files larger than 1MB on this drive.</p>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-primary/20">
              <div>
                <h3 className="text-xl font-semibold text-textPrimary">
                  Found {groups.length} duplicate groups
                </h3>
                <p className="text-sm text-textSecondary mt-1">
                  Total wasted space: {formatSize(totalWastedSize)} • Selected to clean: {formatSize(selectedWastedSize)}
                </p>
              </div>
              <button
                onClick={handleClean}
                disabled={selectedForDeletion.size === 0 || cleaning}
                className="flex items-center gap-2 px-6 py-2 bg-danger hover:bg-danger/80 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {cleaning ? "Moving to Recycle Bin..." : `Clean ${selectedForDeletion.size} Files`}
              </button>
            </div>

            <div className="overflow-auto flex-1 p-6 space-y-6">
              {groups.map((group, idx) => (
                <div key={idx} className="border border-white/10 rounded-lg overflow-hidden bg-primary/30">
                  <div className="px-4 py-3 bg-white/5 flex justify-between items-center border-b border-white/10">
                    <span className="font-medium text-textPrimary flex items-center gap-2">
                      <FileText className="w-4 h-4 text-accent" />
                      Group {idx + 1}
                    </span>
                    <span className="text-warning text-sm font-medium">
                      {formatSize(group.size)} each
                    </span>
                  </div>
                  <div className="divide-y divide-white/5">
                    {group.files.map((file, fileIdx) => {
                      // Extract filename from path
                      const fileName = file.split('\\').pop()?.split('/').pop() || file;
                      return (
                        <div 
                          key={fileIdx} 
                          onClick={() => toggleSelection(file)}
                          className={`p-3 flex items-center gap-4 cursor-pointer transition-colors ${
                            selectedForDeletion.has(file) ? 'bg-danger/10 hover:bg-danger/20' : 'hover:bg-white/5'
                          }`}
                        >
                          <input 
                            type="checkbox" 
                            checked={selectedForDeletion.has(file)}
                            readOnly
                            className="accent-danger w-4 h-4"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-textPrimary truncate" title={fileName}>
                              {fileName}
                            </p>
                            <p className="text-xs text-textSecondary truncate mt-0.5" title={file}>
                              {file}
                            </p>
                          </div>
                          {!selectedForDeletion.has(file) && (
                            <span className="text-xs px-2 py-1 bg-green-500/20 text-green-400 rounded">
                              Keep
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
