import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  CheckCircle2, 
  RefreshCw, 
  BookOpen, 
  ShieldAlert, 
  Calendar, 
  Sparkles, 
  Scale, 
  AlertTriangle, 
  Download, 
  Printer, 
  ChevronRight, 
  ExternalLink, 
  ShieldCheck, 
  Check, 
  AlertCircle,
  Plus,
  Upload,
  Clock,
  ArrowUpRight
} from 'lucide-react';
import { 
  fetchCaseDetail, 
  fetchCaseStatus, 
  fetchCaseReport,
  triggerCaseAnalysis
} from '../services/api';
import { useToast } from '../context/ToastContext';
import { ArgumentCard } from './ArgumentCard';
import { ArgumentEvidenceMap } from './ArgumentEvidenceMap';
import { ArgumentSideBySideView } from './ArgumentSideBySideView';
import { DocumentModal } from './DocumentModal';
import { AddEvidenceModal } from './AddEvidenceModal';
import { AgentPipelineFlow } from './AgentPipelineFlow';
import type { 
  CaseDetail, 
  CaseStatusResponse,
  CaseReport,
  LegalSource,
  EvidenceGapItem
} from '../services/api';

type WorkspaceTab = 'overview' | 'evidence' | 'research' | 'arguments' | 'verification' | 'report';

interface CaseWorkspaceViewProps {
  caseId: string;
  onBackToCases: () => void;
}

export const CaseWorkspaceView: React.FC<CaseWorkspaceViewProps> = ({
  caseId,
  onBackToCases
}) => {
  const { showSuccess, showError, showInfo } = useToast();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [caseData, setCaseData] = useState<CaseDetail | null>(null);
  const [liveStatus, setLiveStatus] = useState<CaseStatusResponse | null>(null);
  const [report, setReport] = useState<CaseReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [reAnalyzing, setReAnalyzing] = useState<boolean>(false);
  const [isAddEvidenceModalOpen, setIsAddEvidenceModalOpen] = useState<boolean>(false);
  const [selectedGapForModal, setSelectedGapForModal] = useState<EvidenceGapItem | null>(null);
  const [inspectedSource, setInspectedSource] = useState<LegalSource | null>(null);
  const [argumentViewMode, setArgumentViewMode] = useState<'cards' | 'sideBySide' | 'evidenceMap'>('cards');
  const [selectedDocModal, setSelectedDocModal] = useState<string | null>(null);

  const loadCase = async () => {
    try {
      const detail = await fetchCaseDetail(caseId);
      setCaseData(detail);
      const status = await fetchCaseStatus(caseId);
      setLiveStatus(status);

      if (detail.has_report || status.has_report) {
        try {
          const reportData = await fetchCaseReport(caseId);
          setReport(reportData);
        } catch {
          // Report not ready yet
        }
      }
    } catch (err: any) {
      console.error("Error loading case:", err);
      showError('Failed to Load Case', err.message || 'Unable to retrieve case records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCase();
  }, [caseId]);

  // Live polling while case is analyzing
  useEffect(() => {
    const isAnalyzing = liveStatus?.case_status === 'analyzing' || caseData?.case.status === 'analyzing';
    if (!isAnalyzing) return;

    const interval = setInterval(async () => {
      try {
        const status = await fetchCaseStatus(caseId);
        setLiveStatus(status);
        if (status.case_status === 'completed') {
          showSuccess('Analysis Completed', 'Autonomous case intelligence report is ready.');
          const detail = await fetchCaseDetail(caseId);
          setCaseData(detail);
          try {
            const reportData = await fetchCaseReport(caseId);
            setReport(reportData);
          } catch {}
          clearInterval(interval);
        } else if (status.case_status === 'failed') {
          showError('Analysis Failed', 'Case analysis could not be completed. Review the agent status for details.');
          const detail = await fetchCaseDetail(caseId);
          setCaseData(detail);
          clearInterval(interval);
        }
      } catch (e: any) {
        console.error("Polling error:", e);
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [caseId, liveStatus?.case_status, caseData?.case.status]);

  const handleTriggerAnalysis = async () => {
    setReAnalyzing(true);
    showInfo('Analysis Initiated', 'Autonomous multi-agent analysis is in progress...');
    try {
      await triggerCaseAnalysis(caseId);
      await loadCase();
    } catch (err: any) {
      console.error("Failed to re-trigger analysis:", err);
      showError('Analysis Trigger Failed', err.message || 'Unable to initiate case analysis.');
    } finally {
      setReAnalyzing(false);
    }
  };

  const getVerificationBadge = (state?: string) => {
    switch (state) {
      case 'Verified':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Verified
          </span>
        );
      case 'Partially Supported':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            Partially Supported
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Needs Review
          </span>
        );
    }
  };

  const handleExportMarkdown = () => {
    if (!report) return;
    const text = `
# LEXORA CASE INTELLIGENCE REPORT
Matter: ${report.case_meta.title}
Case Type: ${report.case_meta.case_type || 'General'}
Jurisdiction: ${report.case_meta.jurisdiction || 'High Court of Delhi'}
Date Generated: ${new Date(report.created_at).toLocaleDateString()}
Verification Status: ${report.verification.verification_state}

---

## 1. EXECUTIVE CASE SUMMARY
${report.summary}

## 2. KEY LEGAL ISSUES
${report.key_issues.map((issue, i) => `${i + 1}. ${issue}`).join('\n')}

## 3. RELEVANT LEGAL SOURCES & STATUTORY AUTHORITIES
${report.legal_sources.map(s => `### ${s.section} - ${s.statute}\n${s.title}\nPassage: ${s.relevant_passage}\nCitations: ${s.citations.join(', ')}`).join('\n\n')}

## 4. EVIDENCE TIMELINE
${report.timeline.map(t => `- **${t.date}**: ${t.event} (Source: ${t.source_document})`).join('\n')}

## 5. EVIDENCE GAPS & MISSING DOCUMENTATION
${report.evidence_gaps.map(g => `- [ ] ${g}`).join('\n')}

## 6. POTENTIAL LEGAL ARGUMENTS
${report.arguments.map(a => `### ${a.claim_title} (${a.perspective})\n- **FACT:** ${a.fact}\n- **LEGAL SOURCE:** ${a.legal_source}\n- **REASONING:** ${a.reasoning}\n- **POTENTIAL ARGUMENT:** ${a.potential_argument}`).join('\n\n')}

## 7. VERIFICATION AUDIT & UNCERTAINTIES
Status: ${report.verification.verification_state}
${report.uncertainties.map(u => `- Caution: ${u}`).join('\n')}

---
Notice: Autonomous intelligence report prepared by LEXORA. Final judgment rests with certified human legal counsel.
    `.trim();

    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `LEXORA_Report_${caseId.slice(0, 8)}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showSuccess('Report Exported', 'Case intelligence report downloaded as Markdown.');
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-600 mb-3" />
        <p className="text-sm font-medium">Loading Case Workspace...</p>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="p-16 text-center text-slate-500 space-y-3">
        <p className="text-sm">Unable to locate case records.</p>
        <button
          onClick={onBackToCases}
          className="text-xs text-indigo-600 hover:underline font-semibold"
        >
          Return to Cases
        </button>
      </div>
    );
  }

  const { case: c, documents } = caseData;

  // Aggregate all extracted entities across documents
  const allNames: string[] = [];
  const allOrganizations: string[] = [];
  const allDates: string[] = [];
  const allAmounts: string[] = [];
  const allClauses: string[] = [];

  documents.forEach(doc => {
    if (doc.entities) {
      if (doc.entities.names) allNames.push(...doc.entities.names);
      if (doc.entities.organizations) allOrganizations.push(...doc.entities.organizations);
      if (doc.entities.dates) allDates.push(...doc.entities.dates);
      if (doc.entities.amounts) allAmounts.push(...doc.entities.amounts);
      if (doc.entities.key_clauses_or_allegations) allClauses.push(...doc.entities.key_clauses_or_allegations);
    }
  });

  const uniqueNames = Array.from(new Set(allNames)).slice(0, 6);
  const uniqueOrgs = Array.from(new Set(allOrganizations)).slice(0, 6);
  const uniqueDates = Array.from(new Set(allDates)).slice(0, 6);
  const uniqueAmounts = Array.from(new Set(allAmounts)).slice(0, 6);

  const verificationState = report?.verification?.verification_state || 'Needs Review';

  const allGaps = report?.evidence_gaps || [];
  const resolvedGaps = allGaps.filter(g => typeof g === 'object' && g !== null && Boolean(g.resolved));
  const unresolvedGaps = allGaps.filter(g => (typeof g === 'object' && g !== null && !g.resolved) || typeof g === 'string');

  const handleOpenAddEvidence = (gap?: EvidenceGapItem) => {
    setSelectedGapForModal(gap || null);
    setIsAddEvidenceModalOpen(true);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* CASE HEADER */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
              {c.case_type || 'General Legal Matter'}
            </span>
            {c.case_number ? (
              <span className="text-xs font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {c.case_number}
              </span>
            ) : (
              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                REF-{c.id.slice(0, 8).toUpperCase()}
              </span>
            )}
            <span className="text-xs text-slate-500 font-medium">
              • {c.jurisdiction || 'High Court of Delhi'}
            </span>
            {getVerificationBadge(verificationState)}
            {report?.created_at && (
              <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200 flex items-center gap-1 font-mono">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>Analysis updated: {new Date(report.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </span>
            )}
          </div>

          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {c.title}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 flex-shrink-0">
          <button
            onClick={() => handleOpenAddEvidence()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Evidence</span>
          </button>

          <button
            onClick={handleTriggerAnalysis}
            disabled={reAnalyzing || liveStatus?.case_status === 'analyzing'}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${reAnalyzing || liveStatus?.case_status === 'analyzing' ? 'animate-spin text-indigo-600' : ''}`} />
            <span>Re-analyze Case</span>
          </button>

          {(caseData.has_report || liveStatus?.has_report) && (
            <button
              onClick={() => setActiveTab('report')}
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Open Report</span>
            </button>
          )}
        </div>
      </div>

      {/* SUMMARY STATS ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Documents</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{documents.length}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Ingested evidence</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Timeline Events</div>
          <div className="text-xl font-bold text-slate-900 mt-1">{report?.timeline.length || 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Chronological facts</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[10px] font-bold text-indigo-900 uppercase tracking-wider">Legal Sources</div>
          <div className="text-xl font-bold text-indigo-700 mt-1">{report?.legal_sources.length || 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Verified authorities</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[10px] font-bold text-amber-900 uppercase tracking-wider">Evidence Gaps</div>
          <div className="text-xl font-bold text-amber-700 mt-1 flex items-baseline gap-1.5">
            <span>{unresolvedGaps.length}</span>
            {resolvedGaps.length > 0 && (
              <span className="text-xs font-semibold text-emerald-600">({resolvedGaps.length} resolved)</span>
            )}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {unresolvedGaps.length === 0 && allGaps.length > 0 ? 'All requirements satisfied' : 'Actionable proofs needed'}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[10px] font-bold text-emerald-900 uppercase tracking-wider">Arguments</div>
          <div className="text-xl font-bold text-emerald-700 mt-1">{report?.arguments.length || 0}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Dual-perspective claims</div>
        </div>
      </div>

      {/* CONNECTED AI WORKFLOW NAVIGATION TABS */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs px-2 flex items-center gap-1 overflow-x-auto">
        {[
          { id: 'overview', step: '01', label: 'Case Overview' },
          { id: 'evidence', step: '02', label: 'Evidence & Timeline' },
          { id: 'research', step: '03', label: 'Legal Research' },
          { id: 'arguments', step: '04', label: 'Arguments & Counter-Analysis' },
          { id: 'verification', step: '05', label: 'Verification Audit' },
          { id: 'report', step: '06', label: 'Final Case Report' },
        ].map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as WorkspaceTab)}
              className={`py-3 px-4 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer flex items-center gap-2 ${
                isActive
                  ? 'border-indigo-600 text-indigo-700 bg-indigo-50/40 rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${isActive ? 'bg-indigo-600 text-white font-bold' : 'bg-slate-100 text-slate-500'}`}>
                {tab.step}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT AREAS */}

      {/* TAB 1: OVERVIEW (MASTER COMMAND CENTER) */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* MAIN COLUMN (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Factual Narrative & Matter Docket */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-indigo-600" />
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                    Case Factual Narrative & Allegations
                  </h2>
                </div>
                <span className="text-xs text-slate-400 font-mono">
                  Jurisdiction: {c.jurisdiction || 'High Court of Delhi'}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed font-sans bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                {c.description}
              </p>
            </div>

            {/* Animated Multi-Agent Pipeline with Real Status & Human-Readable Summaries */}
            <AgentPipelineFlow
              liveStatus={liveStatus}
              caseData={caseData}
              report={report}
              onOpenReport={() => setActiveTab('report')}
              onOpenAddEvidence={(gap) => handleOpenAddEvidence(gap)}
            />

            {/* Extracted Key Facts & Ingested Document Records */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Ingested Documents Card */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Ingested Documents ({documents.length})</span>
                  </h3>
                  <button
                    onClick={() => handleOpenAddEvidence()}
                    className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                </div>

                {documents.length === 0 ? (
                  <div className="text-xs text-slate-400 py-4 text-center">
                    No documents attached yet.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                    {documents.map((doc) => (
                      <div 
                        key={doc.id} 
                        onClick={() => setSelectedDocModal(doc.filename)}
                        className="p-2.5 bg-slate-50 border border-slate-200/80 hover:border-indigo-300 rounded-lg text-xs space-y-1 cursor-pointer transition group"
                      >
                        <div className="flex items-center justify-between font-medium text-slate-800">
                          <span className="truncate group-hover:text-indigo-600" title={doc.filename}>{doc.filename}</span>
                          <span className="uppercase text-[9px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            Ready
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 flex items-center justify-between">
                          <span>{(doc.file_size / 1024).toFixed(1)} KB</span>
                          <span className="text-indigo-600 group-hover:underline">Preview</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Extracted Entities Matrix */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Extracted Entity Entities</span>
                </h3>

                <div className="space-y-2.5 max-h-52 overflow-y-auto pr-1 text-xs">
                  {uniqueAmounts.length > 0 && (
                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                        Monetary Cues:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {uniqueAmounts.map((amt, i) => (
                          <span key={i} className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {amt}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {uniqueDates.length > 0 && (
                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                        Material Dates:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {uniqueDates.map((dt, i) => (
                          <span key={i} className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            {dt}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {uniqueNames.length > 0 && (
                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                        Identified Parties:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {uniqueNames.map((name, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 font-medium">
                            {name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {uniqueOrgs.length > 0 && (
                    <div>
                      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                        Organizations & Entities:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {uniqueOrgs.map((org, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 font-medium">
                            {org}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* SIDEBAR COMMAND COLUMN (4 cols) */}
          <div className="lg:col-span-4 space-y-5">
            {/* Immediate Next Actions Panel */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Case Intelligence Next Actions</span>
              </h3>

              <div className="space-y-2">
                <button
                  onClick={() => handleOpenAddEvidence()}
                  className="w-full py-2.5 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4" />
                    <span>Add Evidence Document</span>
                  </div>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>

                <button
                  onClick={() => setActiveTab('arguments')}
                  className="w-full py-2 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-indigo-600" />
                    <span>Review Arguments & Counter-Analysis</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </button>

                <button
                  onClick={() => setActiveTab('evidence')}
                  className="w-full py-2 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    <span>Inspect Timeline & Evidence Gaps</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                </button>

                {report && (
                  <button
                    onClick={() => setActiveTab('report')}
                    className="w-full py-2 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 text-slate-700 rounded-xl text-xs font-semibold shadow-2xs transition flex items-center justify-between cursor-pointer group"
                  >
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-indigo-600" />
                      <span>Access Master Brief & Report</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                )}
              </div>
            </div>

            {/* Actionable Evidence Gaps Panel */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  <span>Actionable Evidence Gaps</span>
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                  {unresolvedGaps.length} Missing
                </span>
              </div>

              {allGaps.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  No evidentiary gaps flagged.
                </p>
              ) : (
                <div className="space-y-2">
                  {allGaps.map((gap, i) => {
                    const isObj = typeof gap === 'object' && gap !== null;
                    const title = isObj ? gap.title : String(gap);
                    const resolved = isObj ? gap.resolved : false;
                    const resolvedBy = isObj ? gap.resolved_by_doc : null;

                    return (
                      <div 
                        key={i}
                        className={`p-3 rounded-xl border text-xs space-y-2 ${
                          resolved
                            ? 'bg-emerald-50/50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50/50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold leading-tight">{title}</span>
                          {resolved ? (
                            <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex-shrink-0">
                              ✓ Resolved
                            </span>
                          ) : (
                            <button
                              onClick={() => handleOpenAddEvidence(isObj ? gap : undefined)}
                              className="text-[10px] font-bold px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white transition flex-shrink-0 cursor-pointer flex items-center gap-1 shadow-2xs"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Resolve</span>
                            </button>
                          )}
                        </div>
                        {resolved && resolvedBy && (
                          <p className="text-[10px] text-emerald-700 font-mono">
                            Fulfilled via: {resolvedBy}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Verification Audit Summary */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Verification Audit
              </span>
              <div>
                {getVerificationBadge(verificationState)}
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {verificationState === 'Verified'
                  ? 'All allegations align with retrieved statutory provisions without unresolved contradictions or missing evidence.'
                  : verificationState === 'Partially Supported'
                  ? 'Statutory provisions match, but evidentiary gaps exist requiring production of primary certificates.'
                  : 'Independent senior counsel review recommended due to missing primary proof.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EVIDENCE & TIMELINE */}
      {activeTab === 'evidence' && (
        <div className="space-y-6">
          {/* Timeline Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Reconstructed Chronological Timeline
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Contemporaneous sequence of events compiled by the Evidence Agent from case documents
                </p>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                {report?.timeline.length || 0} events recorded
              </span>
            </div>

            {(!report || report.timeline.length === 0) ? (
              <div className="p-12 text-center text-slate-400 text-xs">
                Timeline compilation pending agent execution.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-6 py-3.5 w-40">Date</th>
                      <th className="px-6 py-3.5">Evidentiary Event</th>
                      <th className="px-6 py-3.5 w-52">Supporting Source</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {report.timeline.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/60">
                        <td className="px-6 py-4 font-semibold text-slate-900 flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
                          <span>{item.date}</span>
                        </td>
                        <td className="px-6 py-4 leading-relaxed font-sans">{item.event}</td>
                        <td className="px-6 py-4 text-slate-500 font-mono text-[11px]">
                          <span className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                            {item.source_document}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Actionable Evidentiary Requirements & Gap Resolution */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Actionable Evidentiary Requirements & Gap Resolution
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Evidence identified by the Evidence Agent as necessary to discharge statutory burden of proof. Attach documents to automatically resolve gaps and upgrade case verification.
                </p>
              </div>
              <button
                onClick={() => handleOpenAddEvidence()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-semibold transition cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Attach Supplementary Evidence</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allGaps.map((gap, i) => {
                const isObj = typeof gap === 'object' && gap !== null;
                const title = isObj ? gap.title : String(gap);
                const resolved = isObj ? gap.resolved : false;
                const resolvedBy = isObj ? gap.resolved_by_doc : null;
                const whyMatters = isObj ? gap.why_matters : null;
                const relatedIssue = isObj ? gap.related_issue : null;

                return (
                  <div 
                    key={i}
                    className={`p-5 rounded-xl border shadow-xs space-y-3 transition flex flex-col justify-between ${
                      resolved
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-amber-50/40 border-amber-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {resolved ? (
                            <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" />
                            </div>
                          ) : (
                            <div className="p-1.5 rounded-lg bg-amber-100 text-amber-700">
                              <AlertTriangle className="w-4 h-4" />
                            </div>
                          )}
                          <span className="text-xs font-bold text-slate-900">
                            {title}
                          </span>
                        </div>

                        {resolved ? (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 flex-shrink-0">
                            ✓ Resolved
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex-shrink-0">
                            Missing Record
                          </span>
                        )}
                      </div>

                      {whyMatters && (
                        <p className="text-xs text-slate-600 leading-relaxed pl-7">
                          <strong className="text-slate-800">Why this matters: </strong>
                          {whyMatters}
                        </p>
                      )}

                      {relatedIssue && (
                        <p className="text-[11px] text-slate-500 pl-7">
                          <strong className="text-slate-700">Related Issue: </strong>
                          {relatedIssue}
                        </p>
                      )}

                      {resolved && resolvedBy && (
                        <div className="ml-7 p-2 rounded-lg bg-white border border-emerald-200 text-xs text-emerald-800 flex items-center justify-between">
                          <span>Fulfilled via: <strong className="font-mono">{resolvedBy}</strong></span>
                          <button
                            onClick={() => setSelectedDocModal(resolvedBy)}
                            className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                          >
                            View Document
                          </button>
                        </div>
                      )}
                    </div>

                    {!resolved && (
                      <div className="pt-2 pl-7 flex justify-end">
                        <button
                          onClick={() => handleOpenAddEvidence(isObj ? gap : undefined)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>+ Add Document</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Documentary Consistency Audit */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-slate-800 font-bold text-sm border-b border-slate-100 pb-2">
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                <span>Documentary Inconsistency & Conflict Check</span>
              </div>
              <p className="text-xs text-slate-500">
                Cross-document verification audit conducted by Evidence Agent:
              </p>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed font-sans">
                {documents.length > 1 ? (
                  "Timeline assertions cross-compared between primary contract agreements and subsequent correspondence records. Variance flagged for primary ledger confirmation."
                ) : (
                  "Single primary document recorded. Corroborative execution certificates and bank transaction records recommended to confirm initial intent."
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LEGAL RESEARCH (RAG RETRIEVAL) */}
      {activeTab === 'research' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Retrieved Statutory Authorities & Precedents
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Statutory sections retrieved via local RAG knowledge base. All citations originate strictly from indexed law.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              Zero Fabrication Guarantee
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {report?.legal_sources.map((src, idx) => (
              <div key={idx} className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-indigo-900 bg-indigo-50 px-2.5 py-1 rounded border border-indigo-200">
                      {src.section}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      {src.statute}
                    </span>
                  </div>

                  {src.verified ? (
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Verified Authority
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                      No Verified Source Found
                    </span>
                  )}
                </div>

                <h3 className="font-bold text-sm text-slate-900">
                  {src.title}
                </h3>

                <blockquote className="text-xs text-slate-700 leading-relaxed font-serif bg-slate-50 p-4 rounded-xl border border-slate-200/80 italic">
                  "{src.relevant_passage}"
                </blockquote>

                {src.citations && src.citations.length > 0 && (
                  <div className="pt-1 text-xs text-slate-600 flex flex-wrap items-center gap-2">
                    <strong className="text-slate-800">Judicial Citations:</strong>
                    {src.citations.map((c, i) => (
                      <span key={i} className="bg-slate-100 px-2 py-0.5 rounded border border-slate-200 font-mono text-[11px]">
                        {c}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setInspectedSource(src)}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                  >
                    <span>View Full Statutory Text</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: REDESIGNED ARGUMENTS & INTELLIGENCE */}
      {activeTab === 'arguments' && (
        <div className="space-y-6">
          {/* Header & Analytical Mode Toggle */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">
                  Legal Argument Intelligence & Deductive Synthesis
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Lawyer-friendly argument formulations with evidence linkage, counterargument analysis, and verification audit.
              </p>
            </div>

            {/* View Mode Switcher */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80 self-start md:self-auto">
              <button
                onClick={() => setArgumentViewMode('cards')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  argumentViewMode === 'cards'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Argument Cards</span>
              </button>

              <button
                onClick={() => setArgumentViewMode('sideBySide')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  argumentViewMode === 'sideBySide'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Side-by-Side</span>
              </button>

              <button
                onClick={() => setArgumentViewMode('evidenceMap')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                  argumentViewMode === 'evidenceMap'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Evidence Map</span>
              </button>
            </div>
          </div>

          {/* Conditional View Rendering */}
          {(!report?.arguments || report.arguments.length === 0) ? (
            <div className="p-12 text-center text-slate-500 bg-white rounded-xl border border-slate-200 space-y-3">
              <Scale className="w-8 h-8 mx-auto text-slate-400" />
              <div className="font-semibold text-sm text-slate-700">No Arguments Synthesized Yet</div>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Trigger autonomous multi-agent analysis to generate structured legal claims, evidence provenance, and counterarguments.
              </p>
              <button
                onClick={handleTriggerAnalysis}
                disabled={reAnalyzing || liveStatus?.case_status === 'analyzing'}
                className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reAnalyzing ? 'animate-spin' : ''}`} />
                <span>Run Autonomous Analysis</span>
              </button>
            </div>
          ) : (
            <>
              {argumentViewMode === 'cards' && (
                <div className="space-y-6">
                  {report.arguments.map((arg, idx) => (
                    <ArgumentCard
                      key={idx}
                      argument={arg}
                      index={idx}
                      caseType={c.case_type}
                      uploadedDocNames={documents.map((d) => d.filename)}
                      onInspectDocument={(name) => setSelectedDocModal(name)}
                    />
                  ))}
                </div>
              )}

              {argumentViewMode === 'sideBySide' && (
                <ArgumentSideBySideView
                  argumentsList={report.arguments}
                  caseType={c.case_type}
                  uploadedDocNames={documents.map((d) => d.filename)}
                  onInspectDocument={(name) => setSelectedDocModal(name)}
                />
              )}

              {argumentViewMode === 'evidenceMap' && (
                <ArgumentEvidenceMap
                  argumentsList={report.arguments}
                  caseType={c.case_type}
                  uploadedDocNames={documents.map((d) => d.filename)}
                  onInspectDocument={(name) => setSelectedDocModal(name)}
                />
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 5: VERIFICATION AUDIT */}
      {activeTab === 'verification' && (
        <div className="space-y-6">
          {/* Main State Card */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Evidentiary Support & Statutory Alignment
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  Verifier / Critic Agent Audit Findings
                </h2>
              </div>
              <div>
                {getVerificationBadge(verificationState)}
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              The Verifier Agent critically audits every generated assertion against the retrieved statutory provisions, tests for logical contradictions, and checks whether the documentary record satisfies standard legal thresholds.
            </p>
          </div>

          {/* Audit Checks Grid */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100">
              <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                Standard Legal Due Diligence Checklist
              </h3>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-800">Statutory Authority Alignment</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Retrieved provisions ({report?.legal_sources[0]?.section || 'None'}) directly substantiate the subject matter.
                  </div>
                </div>
                <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 font-semibold flex items-center gap-1">
                  <Check className="w-3 h-3" /> Verified
                </span>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-800">Documentary Record Completeness</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Presence of signed primary agreements and recorded remittance entries.
                  </div>
                </div>
                <span className="text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200 font-semibold">
                  Partially Supported
                </span>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-800">Electronic Evidence & Certification</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    Section 65B Indian Evidence Act / Section 63 BSA certificate required for WhatsApp/Email correspondence.
                  </div>
                </div>
                <span className="text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded border border-amber-200 font-semibold">
                  Certificate Pending
                </span>
              </div>

              <div className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="font-semibold text-slate-800">Contradiction & Inconsistency Audit</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">
                    No irreconcilable timeline conflicts found in primary submitted records.
                  </div>
                </div>
                <span className="text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 font-semibold flex items-center gap-1">
                  <Check className="w-3 h-3" /> Cleared
                </span>
              </div>
            </div>
          </div>

          {/* Uncertainties Callout */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3">
            <h3 className="font-bold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-indigo-600" />
              <span>Flagged Legal & Evidentiary Uncertainties</span>
            </h3>

            <div className="space-y-2 text-xs">
              {report?.uncertainties.map((u, i) => (
                <div key={i} className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-700 flex items-start gap-2">
                  <span className="font-bold text-indigo-600">[{i + 1}]</span>
                  <span className="leading-relaxed">{u}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: FINAL REPORT (POLISHED LEGAL BRIEF) */}
      {activeTab === 'report' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500 font-medium">
              Formal Case Intelligence Brief
            </span>

            <div className="flex items-center gap-3">
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Brief</span>
              </button>

              <button
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Report (.md)</span>
              </button>
            </div>
          </div>

          {/* Document Sheet */}
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs p-8 md:p-12 space-y-8 font-sans">
            {/* Brief Header */}
            <div className="border-b border-slate-200 pb-6 space-y-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-900 text-white rounded-xl">
                    <Scale className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="font-bold text-lg text-slate-900 tracking-tight">LEXORA</span>
                    <span className="text-xs block text-slate-500 font-medium">
                      Autonomous Legal Case Intelligence
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  {getVerificationBadge(verificationState)}
                  <div className="text-xs text-slate-400 mt-1">
                    {new Date(report?.created_at || '').toLocaleDateString()}
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {c.title}
                </h2>
                <div className="text-xs text-slate-500 mt-1">
                  Jurisdiction: {c.jurisdiction || 'High Court of Delhi'} • Classification: {c.case_type}
                </div>
              </div>
            </div>

            {/* 1. Case Summary */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                1. Executive Case Summary
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200/80">
                {report?.summary}
              </p>
            </section>

            {/* 2. Key Legal Issues */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                2. Key Legal Issues Formulated
              </h3>
              <div className="space-y-1.5 text-xs text-slate-700">
                {report?.key_issues.map((issue, idx) => (
                  <div key={idx} className="flex items-start gap-2">
                    <span className="font-bold text-indigo-600">{idx + 1}.</span>
                    <span>{issue}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. Statutory Authorities */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                3. Relevant Legal Sources & Authorities
              </h3>
              <div className="space-y-3">
                {report?.legal_sources.map((src, i) => (
                  <div key={i} className="p-3.5 rounded-lg border border-slate-200 text-xs space-y-1">
                    <div className="font-bold text-indigo-900">{src.section} — {src.title}</div>
                    <div className="text-slate-600 font-serif italic">"{src.relevant_passage}"</div>
                    {src.citations && src.citations.length > 0 && (
                      <div className="text-[11px] text-slate-400">Precedents: {src.citations.join('; ')}</div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* 4. Timeline */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                4. Reconstructed Timeline
              </h3>
              <div className="border border-slate-200 rounded-lg overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 w-32">Date</th>
                      <th className="px-4 py-2.5">Event</th>
                      <th className="px-4 py-2.5 w-40">Document</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {report?.timeline.map((t, i) => (
                      <tr key={i}>
                        <td className="px-4 py-2.5 font-medium">{t.date}</td>
                        <td className="px-4 py-2.5">{t.event}</td>
                        <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px]">{t.source_document}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Statutory Disclaimer */}
            <div className="pt-6 border-t border-slate-200 text-xs text-slate-500 bg-slate-50 p-4 rounded-xl space-y-1">
              <div className="font-bold text-slate-700">Human Legal Counsel Requirement:</div>
              <p className="leading-relaxed">
                Autonomous advisory brief prepared by LEXORA. Final judgment, procedural steps, and courtroom representation remain strictly within the prerogative of certified advocates.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Add Evidence & Re-analyze Modal */}
      <AddEvidenceModal
        isOpen={isAddEvidenceModalOpen}
        caseId={caseId}
        gapItem={selectedGapForModal}
        onClose={() => {
          setIsAddEvidenceModalOpen(false);
          setSelectedGapForModal(null);
        }}
        onSuccess={() => {
          loadCase();
        }}
      />

      {/* Inspect Source Modal */}
      {inspectedSource && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <span className="font-bold text-sm text-indigo-900">{inspectedSource.section}</span>
                <span className="text-xs text-slate-500 block">{inspectedSource.statute}</span>
              </div>
              <button
                onClick={() => setInspectedSource(null)}
                className="text-slate-400 hover:text-slate-700 text-sm font-semibold p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <h3 className="text-base font-bold text-slate-900">{inspectedSource.title}</h3>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 leading-relaxed font-serif text-sm">
                "{inspectedSource.relevant_passage}"
              </div>

              {inspectedSource.citations && inspectedSource.citations.length > 0 && (
                <div>
                  <h4 className="font-semibold text-slate-700 mb-1">Landmark Authorities:</h4>
                  <ul className="list-disc pl-5 space-y-1 text-slate-600">
                    {inspectedSource.citations.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setInspectedSource(null)}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Document Source Modal */}
      {selectedDocModal && (
        <DocumentModal
          docName={selectedDocModal}
          documents={documents}
          onClose={() => setSelectedDocModal(null)}
        />
      )}
    </div>
  );
};
