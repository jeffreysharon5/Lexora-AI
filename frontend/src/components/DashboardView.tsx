import React from 'react';
import { 
  FolderPlus, 
  Files, 
  Briefcase, 
  CheckCircle, 
  Clock, 
  ArrowRight, 
  Sparkles, 
  BookOpen, 
  Layers, 
  ArrowUpRight 
} from 'lucide-react';
import type { CaseItem, CaseStats } from '../services/api';

interface DashboardViewProps {
  stats: CaseStats | null;
  cases: CaseItem[];
  loading: boolean;
  onNewCase: () => void;
  onOpenCase: (caseId: string) => void;
  onViewAllCases: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  cases,
  loading,
  onNewCase,
  onOpenCase,
  onViewAllCases
}) => {
  const completedCases = cases.filter(c => c.status === 'completed');

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {/* Top Banner / Command Center Greeting */}
      <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Autonomous Intelligence Center
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Chambers Overview & Active Matters
          </h1>
          <p className="text-slate-600 text-sm mt-1 max-w-2xl leading-relaxed">
            Autonomous multi-agent legal intelligence platform. Ingest case documents, build chronological evidence timelines, query verified Indian statutory RAG, and generate audit-checked legal reports.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <button
            onClick={onNewCase}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-xs transition cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" />
            <span>Create New Case</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Matters</span>
            <Briefcase className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {stats ? stats.total_cases : 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">Recorded in local registry</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Active Analysis</span>
            <Clock className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {stats ? stats.active_cases : 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">Under agent investigation</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Documents Ingested</span>
            <Files className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {stats ? stats.total_documents : 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">Contracts, deeds, & statements</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Completed Analyses</span>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {stats ? stats.analyzed_cases : 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">Verified case reports ready</div>
        </div>
      </div>

      {/* Two Column Command Grid: Recently Analyzed Cases & Activity Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (8 cols): Recently Analyzed Matters */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Recently Analyzed Matters
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cases with verified agent workflows and synthesized intelligence briefs
                </p>
              </div>

              <button
                onClick={onViewAllCases}
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1"
              >
                <span>View All Cases</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {loading ? (
              <div className="p-12 text-center text-slate-400">
                <Clock className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
                <p className="text-xs">Loading active matters...</p>
              </div>
            ) : completedCases.length === 0 ? (
              <div className="p-12 text-center text-slate-500 space-y-2">
                <BookOpen className="w-8 h-8 mx-auto text-slate-300" />
                <p className="text-xs text-slate-500">No cases analyzed yet.</p>
                <button
                  onClick={onNewCase}
                  className="text-xs text-indigo-600 font-semibold hover:underline"
                >
                  Create your first case
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {completedCases.slice(0, 4).map((c) => (
                  <div
                    key={c.id}
                    onClick={() => onOpenCase(c.id)}
                    className="p-5 hover:bg-slate-50/80 transition cursor-pointer flex items-center justify-between gap-4 group"
                  >
                    <div className="space-y-1 truncate">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-900 group-hover:text-indigo-600 transition truncate">
                          {c.title}
                        </span>
                        <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200 flex-shrink-0">
                          Verified Report Ready
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>{c.case_type || 'General Matter'}</span>
                        <span>•</span>
                        <span>{c.document_count} document(s)</span>
                        <span>•</span>
                        <span>{c.jurisdiction || 'High Court of Delhi'}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 group-hover:bg-indigo-100 px-3 py-1.5 rounded-lg flex items-center gap-1 transition">
                        <span>Open Workspace</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 bg-slate-50/60 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>All reports verified against local statutory knowledge base</span>
            <span className="font-medium text-slate-700">100% Offline Inference</span>
          </div>
        </div>

        {/* Right Column (4 cols): Multi-Agent Architecture & Activity */}
        <div className="lg:col-span-4 space-y-5">
          {/* Agent Pipeline Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
              <Layers className="w-4 h-4 text-indigo-600" />
              <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Autonomous Agent Roster
              </h2>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                <span className="font-medium text-slate-800">01 Orchestrator</span>
                <span className="text-[10px] text-slate-500 font-mono">Case Plan</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                <span className="font-medium text-slate-800">02 Document Agent</span>
                <span className="text-[10px] text-slate-500 font-mono">PyMuPDF / Entity</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                <span className="font-medium text-slate-800">03 Evidence Agent</span>
                <span className="text-[10px] text-slate-500 font-mono">Timeline & Gaps</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                <span className="font-medium text-slate-800">04 Research Agent</span>
                <span className="text-[10px] text-slate-500 font-mono">Statutory RAG</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                <span className="font-medium text-slate-800">05 Argument Agent</span>
                <span className="text-[10px] text-slate-500 font-mono">Fact vs Law</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                <span className="font-medium text-slate-800">06 Verifier Agent</span>
                <span className="text-[10px] text-slate-500 font-mono">Critic & Audit</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-200/60">
                <span className="font-medium text-slate-800">07 Report Agent</span>
                <span className="text-[10px] text-slate-500 font-mono">Brief Synthesis</span>
              </div>
            </div>
          </div>

          {/* Quick Notice */}
          <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200/80 text-xs text-indigo-900 space-y-1.5">
            <div className="font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-600" />
              <span>Zero Fabrication Standard</span>
            </div>
            <p className="text-[11px] text-indigo-900/80 leading-relaxed">
              When citations or sections are unavailable, agents explicitly record "No verified source found."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
