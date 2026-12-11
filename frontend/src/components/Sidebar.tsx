import React from 'react';
import { 
  LayoutDashboard, 
  FolderKanban, 
  PlusCircle, 
  BookOpen, 
  Settings,
  Scale
} from 'lucide-react';

export type NavTab = 'dashboard' | 'cases' | 'new-case' | 'workspace' | 'report' | 'knowledge' | 'settings';

interface SidebarProps {
  currentTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeCaseId: string | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, onSelectTab, activeCaseId }) => {
  const navItems = [
    { id: 'dashboard' as NavTab, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'cases' as NavTab, label: 'Cases', icon: FolderKanban },
    { id: 'new-case' as NavTab, label: 'New Case', icon: PlusCircle },
    { id: 'knowledge' as NavTab, label: 'Knowledge Base', icon: BookOpen },
    { id: 'settings' as NavTab, label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-gradient-to-b from-indigo-950 via-slate-950 to-slate-900 text-slate-200 flex flex-col border-r border-indigo-900/40 flex-shrink-0 select-none shadow-lg">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-indigo-800/50 gap-3 bg-gradient-to-r from-indigo-900/60 to-slate-950/60">
        <div className="p-2 bg-gradient-to-br from-indigo-600 to-indigo-800 text-white rounded-lg shadow-sm border border-indigo-400/30">
          <Scale className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-lg text-white tracking-tight">LEXORA</span>
          <span className="text-[10px] block text-indigo-300/80 font-medium">Legal Case Intelligence</span>
        </div>
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 px-3 py-6 space-y-1">
        <div className="text-[11px] font-semibold text-indigo-300/70 uppercase tracking-wider px-3 mb-2">
          Platform
        </div>

        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition group cursor-pointer ${
                isActive
                  ? 'bg-white/10 text-white border border-indigo-500/50 shadow-inner font-semibold backdrop-blur-xs'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white font-medium'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-indigo-300' : 'text-slate-400 group-hover:text-slate-200'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* Current Active Case Shortcut if selected */}
        {activeCaseId && (
          <div className="pt-6 mt-6 border-t border-indigo-900/40">
            <div className="text-[11px] font-semibold text-indigo-300/70 uppercase tracking-wider px-3 mb-2">
              Active Matter
            </div>
            <button
              onClick={() => onSelectTab('workspace')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition group cursor-pointer ${
                currentTab === 'workspace'
                  ? 'bg-white/10 text-white border border-indigo-500/50 shadow-inner font-semibold backdrop-blur-xs'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white font-medium'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span className="truncate">Case Workspace</span>
            </button>
            <button
              onClick={() => onSelectTab('report')}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs transition group cursor-pointer mt-1 ${
                currentTab === 'report'
                  ? 'bg-white/10 text-white border border-indigo-500/50 shadow-inner font-semibold backdrop-blur-xs'
                  : 'text-slate-400 hover:bg-white/5 hover:text-white font-medium'
              }`}
            >
              <span className="truncate pl-5">Case Report</span>
            </button>
          </div>
        )}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-indigo-900/40 text-xs text-slate-300 bg-slate-950/50">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]"></span>
          <span className="text-slate-200 font-medium">Local Engine Active</span>
        </div>
        <p className="text-[11px] text-slate-400/90 mt-1">
          Zero Cloud API Reliance • Private
        </p>
      </div>
    </aside>
  );
};
