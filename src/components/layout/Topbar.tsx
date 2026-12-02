import { Bell, Search } from "lucide-react";

export function Topbar() {
  return (
    <div className="h-16 border-b border-black/20 bg-primary/50 backdrop-blur-md flex items-center justify-between px-6">
      <div className="flex-1 max-w-xl relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-textSecondary" />
        <input
          type="text"
          placeholder="Search drives, files, or settings..."
          className="w-full bg-surface/50 border border-white/5 rounded-full py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-accent/50 text-textPrimary placeholder:text-textSecondary"
        />
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2 rounded-full hover:bg-white/5 text-textSecondary hover:text-textPrimary transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-danger rounded-full border border-primary"></span>
        </button>
        
        <button className="bg-danger hover:bg-danger/90 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-danger/20">
          Clean Now
        </button>
      </div>
    </div>
  );
}
