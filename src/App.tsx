import { useState } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { DriveOverview } from "./components/drives/DriveOverview";
import { Visualization } from "./components/visualization/Visualization";
import { LargeFiles } from "./components/large-files/LargeFiles";
import { Duplicates } from "./components/duplicates/Duplicates";
import { CacheCleaner } from "./components/cleaner/CacheCleaner";
import { GradleCache } from "./components/gradle/GradleCache";
import { Monitor } from "./components/monitor/Monitor";
import { Chat } from "./components/chat/Chat";
import { History } from "./components/history/History";
import { Settings } from "./components/settings/Settings";

function App() {
  const [activeTab, setActiveTab] = useState("Drives");
  const [selectedDrivePath, setSelectedDrivePath] = useState<string | null>(null);

  const handleDriveSelect = (path: string) => {
    setSelectedDrivePath(path);
    setActiveTab("Visualization");
  };

  const renderContent = () => {
    switch (activeTab) {
      case "Drives":
        return <DriveOverview onDriveSelect={handleDriveSelect} />;
      case "Visualization":
        return <Visualization selectedDrivePath={selectedDrivePath} />;
      case "Large Files":
        return <LargeFiles selectedDrivePath={selectedDrivePath} />;
      case "Duplicates":
        return <Duplicates selectedDrivePath={selectedDrivePath} />;
      case "Cache Cleaner":
        return <CacheCleaner />;
      case "Gradle":
        return <GradleCache />;
      case "Monitor":
        return <Monitor />;
      case "Chat":
        return <Chat />;
      case "History":
        return <History />;
      case "Settings":
        return <Settings />;
      default:
        return <div className="p-8"><h2 className="text-3xl font-bold">{activeTab}</h2><p className="text-textSecondary mt-2">This module is under construction.</p></div>;
    }
  };

  return (
    <div className="flex h-screen bg-primary overflow-hidden text-textPrimary">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 relative overflow-y-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default App;

