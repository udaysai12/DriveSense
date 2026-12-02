import { useCallback, useEffect, useState } from "react";
import {
  FolderCog,
  RefreshCw,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  Folder,
} from "lucide-react";
import type { CacheItem } from "../../types";

function getGradleDescription(name: string): string {
  if (name.startsWith("caches/modules")) return "Downloaded dependency JARs & metadata";
  if (name.startsWith("caches/transforms")) return "Android / Gradle artifact transforms";
  if (name.startsWith("caches/build-cache")) return "Local build task output cache";
  if (name.startsWith("caches/")) return "Versioned Gradle build cache";
  if (name.startsWith("wrapper/dists/")) return "Downloaded Gradle Wrapper distribution";
  if (name === "daemon") return "Gradle daemon logs & registry";
  if (name === "native") return "Extracted native platform libraries";
  if (name === ".tmp") return "Gradle temporary files";
  if (name === "kotlin-profile") return "Kotlin compiler build profiles";
  if (name === "notifications") return "Gradle tool notifications";
  if (name === "undefined-build") return "Aborted build artifacts";
  if (name === "android") return "Android Gradle plugin cache";
  return "Gradle cache directory";
}

function formatSize(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return (bytes / 1024).toFixed(2) + " KB";
  if (mb > 1024) return (mb / 1024).toFixed(2) + " GB";
  return mb.toFixed(2) + " MB";
}

export function GradleCache() {
  const [items, setItems] = useState<CacheItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cleaning, setCleaning] = useState(false);
  const [confirmPermanent, setConfirmPermanent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [cleanedCount, setCleanedCount] = useState(0);
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());

  const loadGradleCache = useCallback(async (preserveStatus = false) => {
    setLoading(true);
    setError(null);
    setConfirmPermanent(false);
    if (!preserveStatus) {
      setWarning(null);
      setCleanedCount(0);
    }
    try {
      if (!window.electronAPI) throw new Error("electronAPI not available.");
      const result = await window.electronAPI.scanGradleCache();
      setItems(result);
      // Select regenerable caches by default; leave wrapper distributions unchecked by default
      setSelectedPaths(
        new Set(
          result
            .filter((item) => !item.name.startsWith("wrapper/dists/"))
            .map((item) => item.path)
        )
      );
    } catch (err: any) {
      setError(err.message || "Failed to scan Gradle cache.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await loadGradleCache();
    })();
    return () => {
      active = false;
    };
  }, [loadGradleCache]);

  const toggleSelection = (targetPath: string) => {
    const next = new Set(selectedPaths);
    if (next.has(targetPath)) next.delete(targetPath);
    else next.add(targetPath);
    setSelectedPaths(next);
  };

  const handleClean = async (permanent: boolean) => {
    if (selectedPaths.size === 0) return;
    setCleaning(true);
    setConfirmPermanent(false);
    setWarning(null);

    let successCount = 0;
    const failed: string[] = [];

    for (const targetPath of Array.from(selectedPaths)) {
      try {
        const res = permanent
          ? await window.electronAPI.deleteGradlePath(targetPath)
          : await window.electronAPI.trashFile(targetPath);
        if (res.success) successCount++;
        else failed.push(res.error ? `${targetPath} (${res.error})` : targetPath);
      } catch (err: any) {
        failed.push(err?.message ? `${targetPath} (${err.message})` : targetPath);
      }
    }

    setCleanedCount(successCount);
    if (failed.length > 0) {
      setWarning(
        `Could not clean ${failed.length} item(s). Close Android Studio or stop running Gradle daemons and try again.`
      );
    }
    setCleaning(false);
    await loadGradleCache(true);
  };

  const totalSize = items.reduce((acc, item) => acc + item.size, 0);
  const selectedSize = items
    .filter((item) => selectedPaths.has(item.path))
    .reduce((acc, item) => acc + item.size, 0);
  const allSelected = items.length > 0 && selectedPaths.size === items.length;

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary rounded-lg text-accent">
          <FolderCog className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-3xl font-bold text-textPrimary">Gradle Cache</h2>
          <p className="text-textSecondary mt-1">
            Inspect and clean Gradle build caches, transforms, daemon logs, and wrapper distributions.
          </p>
        </div>
        <button
          onClick={() => loadGradleCache()}
          disabled={loading || cleaning}
          className="flex items-center gap-2 px-4 py-2 bg-surface hover:bg-surface/80 rounded-lg text-sm border border-white/5 disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading || cleaning ? "animate-spin" : ""}`} />
          Rescan
        </button>
      </div>

      {warning && (
        <div className="mb-4 flex items-center gap-3 p-4 rounded-xl bg-warning/10 border border-warning/20 text-warning text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{warning}</span>
        </div>
      )}

      {cleanedCount > 0 && !loading && (
        <div className="mb-4 flex items-center gap-3 p-4 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 text-sm">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>Successfully cleaned {cleanedCount} Gradle cache item(s).</span>
        </div>
      )}

      <div className="bg-surface rounded-xl border border-white/5 flex-1 flex flex-col overflow-hidden">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <RefreshCw className="w-12 h-12 text-accent animate-spin mb-4" />
            <h3 className="text-lg text-textPrimary">Scanning Gradle Cache...</h3>
            <p className="text-sm text-textSecondary mt-1">Calculating sizes inside ~/.gradle</p>
          </div>
        ) : error ? (
          <div className="p-8">
            <div className="text-danger bg-danger/10 p-4 rounded-lg border border-danger/20">
              {error}
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full min-h-[400px]">
            <CheckCircle2 className="w-16 h-16 text-green-500 opacity-60 mb-4" />
            <h3 className="text-xl font-medium text-textPrimary mb-2">
              {cleanedCount > 0 ? "Gradle cache cleaned!" : "No Gradle cache found"}
            </h3>
            <p className="text-textSecondary text-sm">
              {cleanedCount > 0
                ? `Successfully cleaned ${cleanedCount} item(s).`
                : "No cached Gradle artifacts were detected in your Gradle home directory."}
            </p>
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-white/5 flex flex-wrap items-center justify-between gap-4 bg-primary/20">
              <div>
                <h3 className="text-xl font-semibold text-textPrimary">
                  {items.length} Gradle cache entries ({formatSize(totalSize)} total)
                </h3>
                <p className="text-sm text-textSecondary mt-1">
                  {selectedPaths.size} selected ({formatSize(selectedSize)} to reclaim)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() =>
                    setSelectedPaths(
                      new Set(
                        items
                          .filter((item) => !item.name.startsWith("wrapper/dists/"))
                          .map((item) => item.path)
                      )
                    )
                  }
                  disabled={cleaning}
                  className="px-3 py-2 bg-primary hover:bg-white/10 rounded-lg text-xs font-medium text-textSecondary hover:text-textPrimary border border-white/5 transition-colors disabled:opacity-50"
                >
                  Select Caches Only
                </button>

                <button
                  onClick={() => handleClean(false)}
                  disabled={selectedPaths.size === 0 || cleaning}
                  className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent/80 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  {cleaning ? "Cleaning..." : "Move to Recycle Bin"}
                </button>

                {confirmPermanent ? (
                  <div className="flex items-center gap-2 bg-danger/10 border border-danger/30 rounded-lg px-3 py-1.5">
                    <span className="text-xs text-danger font-medium">Permanently delete?</span>
                    <button
                      onClick={() => handleClean(true)}
                      disabled={cleaning}
                      className="px-2.5 py-1 bg-danger hover:bg-danger/80 text-white rounded text-xs font-medium"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setConfirmPermanent(false)}
                      disabled={cleaning}
                      className="px-2.5 py-1 bg-primary hover:bg-white/10 text-textSecondary rounded text-xs"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmPermanent(true)}
                    disabled={selectedPaths.size === 0 || cleaning}
                    className="flex items-center gap-2 px-4 py-2 bg-danger hover:bg-danger/80 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Permanently
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead className="bg-primary/50 sticky top-0 backdrop-blur-md z-10">
                  <tr>
                    <th className="p-4 w-12 text-center">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={() => {
                          if (allSelected) setSelectedPaths(new Set());
                          else setSelectedPaths(new Set(items.map((item) => item.path)));
                        }}
                        className="accent-danger w-4 h-4"
                      />
                    </th>
                    <th className="p-4 font-medium text-textSecondary border-b border-white/5">
                      Cache Entry
                    </th>
                    <th className="p-4 font-medium text-textSecondary border-b border-white/5">
                      Description
                    </th>
                    <th className="p-4 font-medium text-textSecondary border-b border-white/5 w-32 text-right">
                      Size
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr
                      key={item.path}
                      onClick={() => toggleSelection(item.path)}
                      className="hover:bg-white/5 transition-colors border-b border-white/5 last:border-0 cursor-pointer"
                    >
                      <td className="p-4 text-center">
                        <input
                          type="checkbox"
                          checked={selectedPaths.has(item.path)}
                          readOnly
                          className="accent-danger w-4 h-4"
                        />
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <Folder className="w-4 h-4 text-accent shrink-0" />
                          <div className="min-w-0">
                            <span
                              className="font-medium truncate block max-w-[340px]"
                              title={item.path}
                            >
                              {item.name}
                            </span>
                            <span
                              className="text-xs text-textSecondary truncate block max-w-[340px]"
                              title={item.path}
                            >
                              {item.path}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 text-sm text-textSecondary">
                        {getGradleDescription(item.name)}
                      </td>
                      <td className="p-4 text-right font-medium text-warning">
                        {formatSize(item.size)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
