import React from 'react';
import { User, ShieldCheck, RefreshCw, AlertTriangle, AlertCircle } from 'lucide-react';

export type SystemStatusType = 'active' | 'connecting' | 'attention' | 'offline';

interface TopBarProps {
  activeCaseTitle?: string;
  systemStatus?: SystemStatusType;
  statusTooltip?: string;
}

export const TopBar: React.FC<TopBarProps> = ({ 
  activeCaseTitle, 
  systemStatus = 'connecting',
  statusTooltip
}) => {
  const getStatusBadge = () => {
    switch (systemStatus) {
      case 'active':
        return (
          <div 
            title={statusTooltip || "Backend and Ollama models connected and operational"}
            className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-semibold text-emerald-700 shadow-2xs transition-all"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Local Engine Active</span>
          </div>
        );
      case 'connecting':
        return (
          <div 
            title={statusTooltip || "Checking connection to local AI engine..."}
            className="flex items-center gap-1.5 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full text-xs font-medium text-blue-700 shadow-2xs transition-all"
          >
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
            <RefreshCw className="w-3.5 h-3.5 text-blue-600 animate-spin" />
            <span>Connecting...</span>
          </div>
        );
      case 'attention':
        return (
          <div 
            title={statusTooltip || "Local AI engine running with missing models or degraded performance"}
            className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 rounded-full text-xs font-semibold text-amber-700 shadow-2xs transition-all"
          >
            <span className="w-2 h-2 rounded-full bg-amber-500"></span>
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Attention Required</span>
          </div>
        );
      case 'offline':
      default:
        return (
          <div 
            title={statusTooltip || "LEXORA backend is offline. Start via 'python app.py'"}
            className="flex items-center gap-1.5 px-3 py-1 bg-rose-50 border border-rose-200 rounded-full text-xs font-semibold text-rose-700 shadow-2xs transition-all"
          >
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Offline</span>
          </div>
        );
    }
  };

  return (
    <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      {/* Case Context / Breadcrumb */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Matter:
        </span>
        {activeCaseTitle ? (
          <span className="text-sm font-semibold text-slate-800 bg-slate-100 px-3 py-1 rounded-md border border-slate-200 truncate max-w-md">
            {activeCaseTitle}
          </span>
        ) : (
          <span className="text-sm text-slate-500 italic">
            No active case selected
          </span>
        )}
      </div>

      {/* System Status & User Profile */}
      <div className="flex items-center gap-5">
        {getStatusBadge()}

        <div className="h-5 w-px bg-slate-200"></div>

        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 font-semibold text-xs">
            <User className="w-4 h-4" />
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-semibold text-slate-800">Counsel Chambers</div>
            <div className="text-[11px] text-slate-400">Senior Advocate</div>
          </div>
        </div>
      </div>
    </header>
  );
};
