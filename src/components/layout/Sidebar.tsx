import { HardDrive, PieChart, FileSearch, Copy, Trash2, Activity, Settings, Clock, MessageSquare, FolderCog } from "lucide-react";

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const menuItems = [
    { icon: HardDrive, label: "Drives" },
    { icon: PieChart, label: "Visualization" },
    { icon: FileSearch, label: "Large Files" },
    { icon: Copy, label: "Duplicates" },
    { icon: Trash2, label: "Cache Cleaner" },
    { icon: FolderCog, label: "Gradle" },
    { icon: Activity, label: "Monitor" },
  ];

  const bottomItems = [
    { icon: MessageSquare, label: "Chat" },
    { icon: Clock, label: "History" },
    { icon: Settings, label: "Settings" },
  ];

  return (
    <div className="w-64 bg-surface h-full flex flex-col border-r border-black/20">
      <div className="p-6">
        <h1 className="text-2xl font-bold text-accent flex items-center gap-2">
          <HardDrive className="w-8 h-8" />
          DriveSense
        </h1>
      </div>

      <nav className="flex-1 px-4 space-y-2">
        {menuItems.map((item) => (
          <button
            key={item.label}
            onClick={() => onTabChange(item.label)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === item.label
                ? "bg-accent/10 text-accent font-medium"
                : "text-textSecondary hover:bg-white/5 hover:text-textPrimary"
            }`}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </button>
        ))}
      </nav>

      <div className="p-4 space-y-2 border-t border-white/5">
        {bottomItems.map((item) => (
          <button
            key={item.label}
            onClick={() => onTabChange(item.label)}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeTab === item.label
                ? "bg-accent/10 text-accent font-medium"
                : "text-textSecondary hover:bg-white/5 hover:text-textPrimary"
            }`}
          >
            <item.icon className="w-5 h-5" />
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
