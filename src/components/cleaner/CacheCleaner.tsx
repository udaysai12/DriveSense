import { useEffect, useState } from "react";
import { Trash2, RefreshCw, AlertTriangle, CheckCircle2, FolderCog } from "lucide-react";
import type { CacheCategory, CacheItem } from "../../types";

type CategoryFilter = "All" | CacheCategory;

const CATEGORY_FILTERS: CategoryFilter[] = [
  "All",
  "Gradle Cache",
  "System Temp",
  "App Cache",
];

export function CacheCleaner() {
  const [items, setItems] = useState<CacheItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cleanWarning, setCleanWarning] = useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [activeFilter, setActiveFilter] = useState<CategoryFilter>("All");
  const [cleanedCount, setCleanedCount] = useState(0);

  const scanCache = async (preserveStatus: boolean = false) => {
    setLoading(true);
    setError(null);
    if (!preserveStatus) {
      setCleanWarning(null);
      setCleanedCount(0);
    }
    setSelectedItems(new Set());
    try {
      if (!window.electronAPI) throw new Error("electronAPI not available.");
      const result = await window.electronAPI.scanCache();
      setItems(result);
      // Select non-Gradle temp files by default; Gradle caches are cleaned explicitly or via Gradle tab
      setSelectedItems(
        new Set(result.filter(i => i.category !== "Gradle Cache").map(i => i.path))
      );
    } catch (err: any) {
      setError(err.message || "Failed to scan cache.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    scanCache();
  }, []);

  const toggleSelection = (path: string) => {
    const next = new Set(selectedItems);
    if (next.has(path)) next.delete(path);
    else next.add(path);
    setSelectedItems(next);
  };

  const cleanPaths = async (paths: string[]) => {
    if (paths.length === 0) return;
    setCleaning(true);
    setCleanWarning(null);
    let successCount = 0;
    const failed: string[] = [];

    for (const targetPath of paths) {
      try {
        const res = await window.electronAPI.trashFile(targetPath);
        if (res.success) successCount++;
        else failed.push(res.error ? `${targetPath} (${res.error})` : targetPath);
      } catch (err: any) {
        failed.push(err?.message ? `${targetPath} (${err.message})` : targetPath);
      }
    }

    setCleanedCount(successCount);
    if (failed.length > 0) {
      setCleanWarning(
        `Could not move ${failed.length} item(s) to the Recycle Bin (they may be locked by a running process such as a Gradle daemon or IDE).`
      );
    }
    setCleaning(false);
    await scanCache(true); // Rescan while preserving summary/warnings
  };

  const handleClean = async () => {
    const visibleSelected = filteredItems
      .filter(i => selectedItems.has(i.path))
      .map(i => i.path);
    await cleanPaths(visibleSelected);
  };

  const handleCleanGradle = async () => {
    const gradlePaths = gradleItems.map(i => i.path);
    await cleanPaths(gradlePaths);
  };

  const formatSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    if (mb < 1) return (bytes / 1024).toFixed(2) + " KB";
    if (mb > 1024) return (mb / 1024).toFixed(2) + " GB";
    return mb.toFixed(2) + " MB";
  };

  const gradleItems = items.filter(i => i.category === "Gradle Cache");
  const gradleTotalSize = gradleItems.reduce((acc, curr) => acc + curr.size, 0);

  const filteredItems =
    activeFilter === "All"
      ? items
      : items.filter(i => i.category === activeFilter);

  const visibleSelectedCount = filteredItems.filter(i => selectedItems.has(i.path)).length;
  const totalSelectedSize = filteredItems
    .filter(i => selectedItems.has(i.path))
    .reduce((acc, curr) => acc + curr.size, 0);

  const allVisibleSelected =
    filteredItems.length > 0 && visibleSelectedCount === filteredItems.length;

  const toggleSelectAllVisible = () => {
    const next = new Set(selectedItems);
    if (allVisibleSelected) {
      filteredItems.forEach(i => next.delete(i.path));
    } else {
      filteredItems.forEach(i => next.add(i.path));
    }
    setSelectedItems(next);
  };

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary rounded-lg text-accent">
          <Trash2 className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-3xl font-bold text-textPrimary">Cache & Junk Cleaner</h2>
          <p className="text-textSecondary mt-1">
            Safely move temporary files, system junk, and Gradle caches to the Recycle Bin.
          </p>
        </div>
        <button 
          onClick={() => scanCache()}
          disabled={loading || cleaning}
          className="flex items-center gap-2 px-4 py-2 bg-surface hover:bg-surface/80 rounded-lg text-sm border border-white/5 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${(loading || cleaning) ? "animate-spin" : ""}`} />
          Scan Again
        </button>
      </div>

      {!loading && !error && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4 bg-surface rounded-xl p-4 border border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary rounded-lg text-accent">
              <FolderCog className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-textPrimary">Gradle Cache</h3>
              <p className="text-xs text-textSecondary">
                {gradleItems.length > 0
                  ? `${gradleItems.length} cache entries • ${formatSize(gradleTotalSize)} reclaimable`
                  : "No Gradle cache entries found"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {gradleItems.length > 0 && (
              <>
                <button
                  onClick={() => setActiveFilter("Gradle Cache")}
                  className="px-3 py-2 bg-primary hover:bg-white/10 rounded-lg text-xs font-medium text-textPrimary border border-white/5 transition-colors"
                >
                  Inspect Gradle
                </button>
                <button
                  onClick={handleCleanGradle}
                  disabled={cleaning}
                  className="flex items-center gap-2 px-4 py-2 bg-danger hover:bg-danger/80 text-white rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {cleaning ? "Cleaning..." : `Clean Gradle Cache (${formatSize(gradleTotalSize)})`}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {cleanWarning && (
        <div className="mb-4 flex items-center gap-3 p-4 rounded-xl bg-warning/10 border border-warning/20 text-warning text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{cleanWarning}</span>
        </div>
      )}

      {cleanedCount > 0 && !loading && (
        <div className="mb-4 flex items-center gap-3 p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Successfully moved {cleanedCount} item(s) to the Recycle Bin.</span>
        </div>
      )}

      <div className="bg-surface rounded-xl border border-white/5 flex-1 flex flex-col overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <RefreshCw className="w-12 h-12 text-accent animate-spin mb-4" />
            <h3 className="text-lg text-textPrimary">Scanning Temporary & Gradle Cache Folders...</h3>
          </div>
        ) : error ? (
          <div className="p-8">
            <div className="text-danger bg-danger/10 p-4 rounded-lg border border-danger/20">{error}</div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            {cleanedCount > 0 ? (
              <>
                <CheckCircle2 className="w-16 h-16 text-green-500 mb-4" />
                <h3 className="text-xl font-medium text-textPrimary mb-2">Clean up complete!</h3>
                <p className="text-textSecondary">Successfully moved {cleanedCount} item(s) to the Recycle Bin.</p>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-16 h-16 text-green-500 opacity-50 mb-4" />
                <h3 className="text-xl font-medium text-textPrimary mb-2">Your system is clean</h3>
                <p className="text-textSecondary">No temporary or Gradle cache files found.</p>
              </>
            )}
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="px-6 pt-4 pb-3 border-b border-white/5 flex flex-wrap items-center gap-2 bg-primary/10">
              {CATEGORY_FILTERS.map((cat) => {
                const catItems = cat === "All" ? items : items.filter(i => i.category === cat);
                const catSize = catItems.reduce((acc, curr) => acc + curr.size, 0);
                const isActive = activeFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setActiveFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                      isActive
                        ? "bg-accent/15 text-accent border-accent/30"
                        : "bg-primary/40 text-textSecondary border-white/5 hover:text-textPrimary"
                    }`}
                  >
                    {cat} ({catItems.length} • {formatSize(catSize)})
                  </button>
                );
              })}
            </div>

            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-primary/20">
              <div>
                <h3 className="text-xl font-semibold text-textPrimary">
                  Found {filteredItems.length} {activeFilter === "All" ? "cache items" : `${activeFilter} items`}
                </h3>
                <p className="text-sm text-textSecondary mt-1">
                  {visibleSelectedCount} selected ({formatSize(totalSelectedSize)})
                </p>
              </div>
              <button
                onClick={handleClean}
                disabled={visibleSelectedCount === 0 || cleaning}
                className="flex items-center gap-2 px-6 py-2 bg-danger hover:bg-danger/80 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {cleaning ? "Moving to Recycle Bin..." : "Clean Selected"}
              </button>
            </div>

            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center flex-1 p-8 text-textSecondary">
                No items in {activeFilter}.
              </div>
            ) : (
              <div className="overflow-auto flex-1">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-primary/50 sticky top-0 backdrop-blur-md z-10">
                    <tr>
                      <th className="p-4 w-12 text-center">
                        <input 
                          type="checkbox" 
                          checked={allVisibleSelected}
                          onChange={toggleSelectAllVisible}
                          className="accent-danger w-4 h-4"
                        />
                      </th>
                      <th className="p-4 font-medium text-textSecondary border-b border-white/5">Name</th>
                      <th className="p-4 font-medium text-textSecondary border-b border-white/5">Category</th>
                      <th className="p-4 font-medium text-textSecondary border-b border-white/5 w-32 text-right">Size</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => (
                      <tr 
                        key={item.path} 
                        onClick={() => toggleSelection(item.path)}
                        className="hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 cursor-pointer"
                      >
                        <td className="p-4 text-center">
                          <input 
                            type="checkbox" 
                            checked={selectedItems.has(item.path)}
                            readOnly
                            className="accent-danger w-4 h-4"
                          />
                        </td>
                        <td className="p-4">
                          <span className="font-medium truncate block max-w-[360px]" title={item.path}>{item.name}</span>
                          <span className="text-xs text-textSecondary truncate block max-w-[360px]" title={item.path}>{item.path}</span>
                        </td>
                        <td className="p-4">
                          <span className="px-2 py-1 bg-white/5 rounded-md text-xs text-textSecondary">
                            {item.category}
                          </span>
                        </td>
                        <td className="p-4 text-right font-medium text-warning">
                          {formatSize(item.size)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
