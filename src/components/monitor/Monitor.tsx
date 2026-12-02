import { useEffect, useState } from "react";
import { Activity, RefreshCw } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import type { DriveInfo } from "../../types";

export function Monitor() {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const pollDrives = async () => {
    try {
      if (!window.electronAPI) return;
      const result = await window.electronAPI.getDrives();
      
      const now = new Date().toLocaleTimeString();
      const dataPoint: any = { time: now };
      
      result.forEach(drive => {
        const usedSpaceGB = (drive.total_space - drive.available_space) / (1024 * 1024 * 1024);
        dataPoint[drive.mount_point || drive.name] = parseFloat(usedSpaceGB.toFixed(2));
      });

      setHistory(prev => {
        const next = [...prev, dataPoint];
        if (next.length > 20) return next.slice(next.length - 20); // Keep last 20 points
        return next;
      });
    } catch (err) {
      console.error("Monitor polling failed:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    pollDrives();
    const interval = setInterval(pollDrives, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, []);

  // Extract unique drive names for rendering lines
  const drives = history.length > 0 
    ? Object.keys(history[0]).filter(key => key !== 'time') 
    : [];

  const colors = ["#E7C3CC", "#E1D488", "#133B34", "#6E0F2E"];

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary rounded-lg text-accent">
          <Activity className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h2 className="text-3xl font-bold text-textPrimary">Real-Time Monitor</h2>
          <p className="text-textSecondary mt-1">Live dashboard of disk usage and activity over time.</p>
        </div>
      </div>

      <div className="bg-surface rounded-xl p-8 border border-white/5 flex-1 flex flex-col min-h-[400px]">
        {loading && history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <RefreshCw className="w-12 h-12 text-accent animate-spin mb-4" />
            <h3 className="text-lg text-textPrimary">Initializing Monitor...</h3>
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full">
            <h3 className="text-lg text-textPrimary">No drive data available.</h3>
          </div>
        ) : (
          <>
            <h3 className="text-xl font-medium text-textPrimary mb-6">Live Disk Usage (GB)</h3>
            <div className="w-full h-[400px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                  <XAxis dataKey="time" stroke="#ffffff50" />
                  <YAxis stroke="#ffffff50" domain={['auto', 'auto']} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#3C2739', border: '1px solid #ffffff10', borderRadius: '8px' }}
                    itemStyle={{ color: '#F5F0F2' }}
                  />
                  {drives.map((drive, idx) => (
                    <Line 
                      key={drive}
                      type="monotone" 
                      dataKey={drive} 
                      name={drive}
                      stroke={colors[idx % colors.length]} 
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 8 }}
                      animationDuration={500}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-8 flex gap-4 justify-center">
              {drives.map((drive, idx) => (
                <div key={drive} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: colors[idx % colors.length] }} />
                  <span className="text-sm text-textSecondary">{drive}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
