import { Settings as SettingsIcon } from "lucide-react";

export function Settings() {
  return (
    <div className="p-8 h-full">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary rounded-lg text-accent">
          <SettingsIcon className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-3xl font-bold text-textPrimary">Settings</h2>
          <p className="text-textSecondary mt-1">Configure application preferences and behavior.</p>
        </div>
      </div>
      <div className="bg-surface rounded-xl p-8 border border-white/5 flex flex-col items-center justify-center min-h-[400px]">
        <SettingsIcon className="w-16 h-16 text-textSecondary opacity-50 mb-4" />
        <h3 className="text-xl font-medium text-textSecondary">Coming in Phase 9</h3>
      </div>
    </div>
  );
}
