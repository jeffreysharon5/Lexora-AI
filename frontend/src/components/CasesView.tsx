import React, { useState, useMemo } from 'react';
import { 
  FolderKanban, 
  Search, 
  PlusCircle, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  ArrowRight, 
  Calendar,
  Briefcase
} from 'lucide-react';
import type { CaseItem } from '../services/api';

interface CasesViewProps {
  cases: CaseItem[];
  loading: boolean;
  onNewCase: () => void;
  onOpenCase: (caseId: string) => void;
}

export const CasesView: React.FC<CasesViewProps> = ({
  cases,
  loading,
  onNewCase,
  onOpenCase,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');

  // Unique case types for filter dropdown
  const caseTypes = useMemo(() => {
    const types = new Set<string>();
    cases.forEach(c => {
      if (c.case_type) types.add(c.case_type);
    });
    return Array.from(types);
  }, [cases]);

  // Filtered and sorted cases
  const filteredCases = useMemo(() => {
    return cases
      .filter(c => {
        const matchesSearch = 
          c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (c.case_number && c.case_number.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (c.jurisdiction && c.jurisdiction.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
        const matchesType = typeFilter === 'all' || c.case_type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') {
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        }
        if (sortBy === 'oldest') {
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }
        return a.title.localeCompare(b.title);
      });
  }, [cases, searchQuery, statusFilter, typeFilter, sortBy]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            Analyzed
          </span>
        );
      case 'analyzing':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3 text-blue-600 animate-spin" />
            Processing
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertCircle className="w-3 h-3 text-rose-600" />
            Attention Needed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            Draft
          </span>
        );
    }
  };

  const formatDate = (isoString?: string) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Page Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-100">
            <FolderKanban className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Case Registry & Management
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Comprehensive index of all recorded legal matters, evidence repositories, and analytical briefs.
            </p>
          </div>
        </div>

        <button
          onClick={onNewCase}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-xs transition flex-shrink-0 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Case File</span>
        </button>
      </div>

      {/* Search, Filter, and Controls Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Search Box */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search by case title, case number, or court..."
              className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
            />
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Analyzed</option>
              <option value="analyzing">Processing</option>
              <option value="draft">Draft</option>
              <option value="failed">Attention Needed</option>
            </select>
          </div>

          {/* Case Type Filter */}
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-white truncate"
            >
              <option value="all">All Case Types</option>
              {caseTypes.map((type, i) => (
                <option key={i} value={type}>{type}</option>
              ))}
            </select>
          </div>

          {/* Sort By */}
          <div className="md:col-span-2">
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-white"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title">Title (A-Z)</option>
            </select>
          </div>
        </div>

        {/* Filter Summary Counter */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
          <span>
            Showing <strong className="text-slate-800">{filteredCases.length}</strong> of {cases.length} total matters
          </span>

          {(searchQuery || statusFilter !== 'all' || typeFilter !== 'all') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setTypeFilter('all');
              }}
              className="text-indigo-600 hover:underline font-medium"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Case Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-slate-500">
            <Clock className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
            <p className="text-sm font-medium">Loading case registry...</p>
          </div>
        ) : filteredCases.length === 0 ? (
          <div className="p-16 text-center text-slate-500 space-y-3">
            <Briefcase className="w-10 h-10 mx-auto text-slate-300" />
            <h3 className="text-base font-semibold text-slate-800">No matching cases found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Adjust your search keywords or filter criteria, or register a new case file.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5">Matter Title & Ref</th>
                  <th className="px-6 py-3.5">Jurisdiction</th>
                  <th className="px-6 py-3.5">Classification</th>
                  <th className="px-6 py-3.5">Evidence Docs</th>
                  <th className="px-6 py-3.5">Workflow Status</th>
                  <th className="px-6 py-3.5">Registered</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCases.map((c) => (
                  <tr 
                    key={c.id} 
                    onClick={() => onOpenCase(c.id)}
                    className="hover:bg-slate-50/80 transition cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-slate-900 group-hover:text-indigo-600 transition">
                        {c.title}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {c.case_number ? (
                          <span className="text-[11px] font-mono text-slate-400">
                            {c.case_number}
                          </span>
                        ) : (
                          <span className="text-[11px] font-mono text-slate-400">
                            REF-{c.id.slice(0, 8).toUpperCase()}
                          </span>
                        )}
                        <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded border border-slate-200">
                          Demo Matter
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-xs">
                      {c.jurisdiction || 'High Court of Delhi'}
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-xs">
                      <span className="inline-block max-w-[180px] truncate" title={c.case_type}>
                        {c.case_type || 'Civil / Criminal'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-600 text-xs">
                      <span className="font-semibold text-slate-800">{c.document_count}</span> files
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(c.status)}
                    </td>
                    <td className="px-6 py-4 text-slate-500 text-xs">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>{formatDate(c.created_at)}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 group-hover:text-indigo-800 bg-indigo-50 group-hover:bg-indigo-100 px-3 py-1 rounded-md transition">
                        <span>Open Workspace</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
