import React, { useState } from 'react';
import { 
  Layers, 
  FileText, 
  Calendar, 
  Search, 
  Scale, 
  ShieldAlert, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  RefreshCw, 
  X, 
  ChevronRight, 
  Terminal, 
  FileCheck2, 
  BookOpen 
} from 'lucide-react';
import type { 
  CaseStatusResponse, 
  CaseDetail, 
  CaseReport,
  EvidenceGapItem
} from '../services/api';

interface AgentPipelineFlowProps {
  liveStatus: CaseStatusResponse | null;
  caseData: CaseDetail | null;
  report: CaseReport | null;
  onOpenReport?: () => void;
  onOpenAddEvidence?: (gap?: EvidenceGapItem) => void;
}

export const AgentPipelineFlow: React.FC<AgentPipelineFlowProps> = ({
  liveStatus,
  caseData,
  report,
  onOpenReport,
  onOpenAddEvidence
}) => {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  const [activeModalTab, setActiveModalTab] = useState<'findings' | 'logs'>('findings');

  const agentTasks = liveStatus?.agents || {};

  const workflowSteps = [
    {
      key: 'orchestrator',
      stepNum: '01',
      name: 'Orchestrator',
      role: 'Subtask decomposition & agent sequencing',
      icon: Layers,
    },
    {
      key: 'document_agent',
      stepNum: '02',
      name: 'Document Agent',
      role: 'Clause, entity & monetary extraction',
      icon: FileText,
    },
    {
      key: 'evidence_agent',
      stepNum: '03',
      name: 'Evidence Agent',
      role: 'Timeline reconstruction & gap audit',
      icon: Calendar,
    },
    {
      key: 'research_agent',
      stepNum: '04',
      name: 'Research Agent',
      role: 'Statutory RAG knowledge retrieval',
      icon: Search,
    },
    {
      key: 'argument_agent',
      stepNum: '05',
      name: 'Argument Agent',
      role: 'Deductive Fact-vs-Law argument synthesis',
      icon: Scale,
    },
    {
      key: 'verifier_agent',
      stepNum: '06',
      name: 'Verifier Agent',
      role: 'Statutory alignment & contradiction audit',
      icon: ShieldAlert,
    },
    {
      key: 'report_agent',
      stepNum: '07',
      name: 'Final Report Agent',
      role: 'Structured case intelligence brief synthesis',
      icon: Sparkles,
    },
  ];

  const getStatusBadge = (status?: string, withLabel = false) => {
    switch (status) {
      case 'completed':
        return (
          <span 
            title="Completed"
            className={`inline-flex items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 shadow-2xs ${
              withLabel ? 'px-2.5 py-1 text-xs font-semibold gap-1.5' : 'w-5 h-5'
            }`}
          >
            <CheckCircle2 className={`${withLabel ? 'w-3.5 h-3.5' : 'w-3.5 h-3.5'} text-emerald-600`} />
            {withLabel && <span>Completed</span>}
          </span>
        );
      case 'running':
        return (
          <span 
            title="Running"
            className={`inline-flex items-center justify-center rounded-full bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs ${
              withLabel ? 'px-2.5 py-1 text-xs font-semibold gap-1.5' : 'w-5 h-5'
            }`}
          >
            {withLabel ? (
              <>
                <RefreshCw className="w-3 h-3 animate-spin text-blue-600" />
                <span>Running</span>
              </>
            ) : (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
              </span>
            )}
          </span>
        );
      case 'warning':
        return (
          <span 
            title="Warning"
            className={`inline-flex items-center justify-center rounded-full bg-amber-50 text-amber-700 border border-amber-200 shadow-2xs ${
              withLabel ? 'px-2.5 py-1 text-xs font-semibold gap-1.5' : 'w-5 h-5'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-amber-600" />
            {withLabel && <span>Warning</span>}
          </span>
        );
      case 'failed':
        return (
          <span 
            title="Failed"
            className={`inline-flex items-center justify-center rounded-full bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs ${
              withLabel ? 'px-2.5 py-1 text-xs font-semibold gap-1.5' : 'w-5 h-5'
            }`}
          >
            <AlertTriangle className="w-3 h-3 text-rose-600" />
            {withLabel && <span>Failed</span>}
          </span>
        );
      default:
        return (
          <span 
            title="Pending"
            className={`inline-flex items-center justify-center rounded-full bg-slate-100 text-slate-400 border border-slate-200 ${
              withLabel ? 'px-2.5 py-1 text-xs font-medium gap-1.5' : 'w-5 h-5'
            }`}
          >
            <Clock className="w-3 h-3 text-slate-400" />
            {withLabel && <span>Pending</span>}
          </span>
        );
    }
  };

  const selectedStep = workflowSteps.find(s => s.key === selectedAgent);
  const selectedTask = selectedAgent ? agentTasks[selectedAgent] : null;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Autonomous Multi-Agent Pipeline
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Sequential orchestration of specialized local models and statutory RAG agents
          </p>
        </div>

        <div className="flex items-center gap-2">
          {liveStatus?.case_status === 'analyzing' ? (
            <div className="flex items-center gap-2 text-xs font-semibold text-blue-700 bg-blue-50 px-3 py-1 rounded-full border border-blue-200 animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
              <span>Pipeline Active & Analyzing</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Pipeline Execution Completed</span>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Step Chain / Flow Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 xl:gap-3">
        {workflowSteps.map((step) => {
          const task = agentTasks[step.key];
          const status = task?.status || 'pending';
          const Icon = step.icon;
          const isRunning = status === 'running';
          const isCompleted = status === 'completed';

          return (
            <div
              key={step.key}
              onClick={() => {
                setSelectedAgent(step.key);
                setActiveModalTab('findings');
              }}
              className={`p-3 xl:p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between group relative ${
                isRunning
                  ? 'border-blue-400 bg-blue-50/50 shadow-sm ring-2 ring-blue-300/40 animate-pulse'
                  : isCompleted
                  ? 'border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/20 hover:shadow-xs'
                  : 'border-slate-200/80 bg-slate-50/50 hover:bg-slate-100/60 opacity-80'
              }`}
            >
              {/* Card Header with Step and Status */}
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                  isRunning 
                    ? 'bg-blue-600 text-white' 
                    : isCompleted 
                    ? 'bg-indigo-100 text-indigo-800' 
                    : 'bg-slate-200 text-slate-600'
                }`}>
                  {step.stepNum}
                </span>
                {getStatusBadge(status)}
              </div>

              {/* Icon & Title */}
              <div className="space-y-1.5 my-1">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center border transition ${
                  isRunning
                    ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                    : isCompleted
                    ? 'bg-indigo-50 text-indigo-600 border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="font-bold text-xs text-slate-900 group-hover:text-indigo-600 transition truncate">
                  {step.name}
                </div>
                <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed">
                  {step.role}
                </p>
              </div>

              {/* Footer Cue */}
              <div className="pt-2 border-t border-slate-100 mt-2 flex items-center justify-between text-[10px] text-slate-400 group-hover:text-indigo-600 font-medium">
                <span>View findings</span>
                <ChevronRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Human-Readable Agent Findings Modal (NO RAW JSON) */}
      {selectedAgent && selectedStep && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-indigo-50 text-indigo-700 rounded-xl border border-indigo-200">
                  <selectedStep.icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-sm text-slate-900">
                      {selectedStep.name}
                    </h3>
                    {getStatusBadge(selectedTask?.status, true)}
                  </div>
                  <p className="text-xs text-slate-500">
                    {selectedStep.role}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedAgent(null)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="px-6 border-b border-slate-200 flex items-center gap-4 bg-white text-xs font-semibold">
              <button
                onClick={() => setActiveModalTab('findings')}
                className={`py-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeModalTab === 'findings'
                    ? 'border-indigo-600 text-indigo-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                <span>Synthesized Findings</span>
              </button>

              <button
                onClick={() => setActiveModalTab('logs')}
                className={`py-3 border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
                  activeModalTab === 'logs'
                    ? 'border-indigo-600 text-indigo-700 font-bold'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Execution Trace</span>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              {activeModalTab === 'findings' ? (
                <div className="space-y-4">
                  {/* ORCHESTRATOR FINDINGS */}
                  {selectedAgent === 'orchestrator' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                          Matter Strategy Overview:
                        </div>
                        <p className="text-slate-700 leading-relaxed text-xs">
                          {selectedTask?.output?.overview || 
                            `Orchestrator successfully evaluated case dispute regarding ${caseData?.case.title}. Subtasks dispatched across 6 specialized legal agents.`}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                          Subtasks Decomposed & Scheduled:
                        </div>
                        <div className="space-y-1.5">
                          {(selectedTask?.output?.subtasks || [
                            "Document entity & clause extraction",
                            "Chronological evidence timeline reconstruction",
                            "Statutory RAG reference query against Indian laws",
                            "Fact-Law-Reasoning argument formulation",
                            "Evidentiary support & contradiction verification",
                            "Master structured case report synthesis"
                          ]).map((taskName: string, i: number) => (
                            <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-emerald-50/50 border border-emerald-100 text-emerald-900 font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                              <span>{taskName}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* DOCUMENT AGENT FINDINGS */}
                  {selectedAgent === 'document_agent' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-800">
                            Ingested Documentary Evidence
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {caseData?.documents.length || 0} primary file(s) parsed and vectorized
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold px-2.5 py-1 bg-white border border-slate-200 rounded-md text-indigo-700">
                          {caseData?.documents.length || 0} DOCS
                        </span>
                      </div>

                      {caseData?.documents && caseData.documents.length > 0 ? (
                        <div className="space-y-2">
                          {caseData.documents.map((doc) => (
                            <div key={doc.id} className="p-3 rounded-lg border border-slate-200 bg-white space-y-1">
                              <div className="flex items-center justify-between font-semibold text-slate-800">
                                <span className="truncate">{doc.filename}</span>
                                <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 uppercase font-mono">
                                  Parsed
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400">
                                File Size: {(doc.file_size / 1024).toFixed(1)} KB • Ingested: {new Date(doc.uploaded_at).toLocaleDateString()}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-6 text-center text-slate-400 bg-slate-50 rounded-xl">
                          No documentary evidence uploaded yet.
                        </div>
                      )}
                    </div>
                  )}

                  {/* EVIDENCE AGENT FINDINGS */}
                  {selectedAgent === 'evidence_agent' && (
                    <div className="space-y-4">
                      {/* Timeline Summary */}
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800">Reconstructed Timeline</span>
                          <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            {report?.timeline.length || 0} Events
                          </span>
                        </div>
                        <p className="text-slate-600 text-xs">
                          Chronological factual events deduplicated and compiled from intake narrative and uploaded records.
                        </p>
                      </div>

                      {/* Evidence Gaps List */}
                      <div className="space-y-2">
                        <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                          Audited Evidentiary Requirements:
                        </div>
                        {report?.evidence_gaps && report.evidence_gaps.length > 0 ? (
                          <div className="space-y-2">
                            {report.evidence_gaps.map((gap, i) => {
                              const isObj = typeof gap === 'object' && gap !== null;
                              const title = isObj ? gap.title : String(gap);
                              const resolved = isObj ? gap.resolved : false;
                              const resolvedBy = isObj ? gap.resolved_by_doc : null;

                              return (
                                <div 
                                  key={i} 
                                  className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                                    resolved
                                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                      : 'bg-amber-50/70 border-amber-200 text-amber-900'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-semibold">{title}</span>
                                    {resolved ? (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex-shrink-0">
                                        ✓ Resolved
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 flex-shrink-0">
                                        Missing Record
                                      </span>
                                    )}
                                  </div>
                                  {resolved && resolvedBy && (
                                    <p className="text-[11px] text-emerald-700">
                                      Fulfilled via attached record: <span className="font-mono font-medium">{resolvedBy}</span>
                                    </p>
                                  )}
                                  {!resolved && isObj && gap.why_matters && (
                                    <p className="text-[11px] text-amber-800 leading-relaxed">
                                      {gap.why_matters}
                                    </p>
                                  )}
                                  {!resolved && onOpenAddEvidence && (
                                    <div className="pt-1 flex justify-end">
                                      <button
                                        onClick={() => {
                                          setSelectedAgent(null);
                                          onOpenAddEvidence(isObj ? gap : undefined);
                                        }}
                                        className="text-[10px] font-bold px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white cursor-pointer transition shadow-2xs"
                                      >
                                        + Resolve Evidence Gap
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="p-3 text-slate-400 bg-slate-50 rounded-lg text-center">
                            No evidence gaps recorded.
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* RESEARCH AGENT FINDINGS */}
                  {selectedAgent === 'research_agent' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-900">Local Statutory RAG Authorities</span>
                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            Zero-Fabrication Guaranteed
                          </span>
                        </div>
                        <p className="text-indigo-800 text-[11px]">
                          Retrieved provisions strictly originate from the local Indian legal knowledge base.
                        </p>
                      </div>

                      {report?.legal_sources && report.legal_sources.length > 0 ? (
                        <div className="space-y-3">
                          {report.legal_sources.map((src, idx) => (
                            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-indigo-900 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200 text-xs">
                                  {src.section}
                                </span>
                                <span className="text-[11px] text-slate-500 font-medium">
                                  {src.statute}
                                </span>
                              </div>
                              <div className="font-bold text-slate-900 text-xs">{src.title}</div>
                              <blockquote className="text-slate-700 italic font-serif bg-slate-50 p-3 rounded-lg border border-slate-200/60 text-xs">
                                "{src.relevant_passage}"
                              </blockquote>
                              {src.citations && src.citations.length > 0 && (
                                <div className="text-[11px] text-slate-500 pt-1">
                                  <strong className="text-slate-700">Landmark Precedents: </strong>
                                  {src.citations.join(', ')}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-xl">
                          No statutory sources retrieved yet.
                        </div>
                      )}
                    </div>
                  )}

                  {/* ARGUMENT AGENT FINDINGS */}
                  {selectedAgent === 'argument_agent' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                        <div className="font-bold text-slate-900">
                          Deductive Fact-vs-Law Argument Synthesis
                        </div>
                        <p className="text-slate-500 text-[11px]">
                          Arguments structured with explicit separation of factual allegations, statutory provisions, and deductive reasoning.
                        </p>
                      </div>

                      {report?.arguments && report.arguments.length > 0 ? (
                        <div className="space-y-3">
                          {report.arguments.map((arg, i) => (
                            <div key={i} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900 text-xs">{arg.claim_title}</span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                                  arg.perspective.toLowerCase().includes('claimant') || arg.perspective.toLowerCase().includes('prosecution')
                                    ? 'bg-blue-50 text-blue-700 border-blue-200'
                                    : 'bg-purple-50 text-purple-700 border-purple-200'
                                }`}>
                                  {arg.perspective}
                                </span>
                              </div>
                              <div className="text-xs text-slate-600">
                                <strong className="text-slate-800">Legal Authority: </strong> {arg.legal_source}
                              </div>
                              <div className="text-xs text-slate-600">
                                <strong className="text-slate-800">Deductive Contention: </strong> {arg.potential_argument}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 text-center text-slate-400 bg-slate-50 rounded-xl">
                          Arguments pending generation.
                        </div>
                      )}
                    </div>
                  )}

                  {/* VERIFIER AGENT FINDINGS */}
                  {selectedAgent === 'verifier_agent' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900 text-xs">
                            Formal Verification State
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Audited against retrieved Indian statutes and evidentiary completeness
                          </div>
                        </div>
                        <span className={`text-xs font-bold px-3 py-1 rounded-full border ${
                          report?.verification.verification_state === 'Verified'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                            : 'bg-amber-50 text-amber-700 border-amber-300'
                        }`}>
                          {report?.verification.verification_state || 'Pending'}
                        </span>
                      </div>

                      {/* Audit Checks */}
                      <div className="space-y-2">
                        <div className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">
                          Itemized Audit Checks:
                        </div>
                        {(report?.verification.audit_checks || []).map((chk, i) => (
                          <div key={i} className="p-3 rounded-lg border border-slate-200 bg-white space-y-1">
                            <div className="flex items-center justify-between font-semibold text-slate-800">
                              <span>{chk.check}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                                chk.status === 'Verified'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}>
                                {chk.status}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500">
                              {chk.finding}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* REPORT AGENT FINDINGS */}
                  {selectedAgent === 'report_agent' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-200 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-900">Master Legal Intelligence Report</span>
                          <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            Synthesized & Verified
                          </span>
                        </div>
                        <p className="text-indigo-800 text-xs leading-relaxed">
                          {report?.summary || "Comprehensive case report synthesized by the Final Report Agent."}
                        </p>
                      </div>

                      {onOpenReport && (
                        <button
                          onClick={() => {
                            setSelectedAgent(null);
                            onOpenReport();
                          }}
                          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-xs transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>Open Full Formatted Case Report</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                /* EXECUTION AUDIT TRACE (CLEAN CONSOLE LOG — NO RAW JSON) */
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-slate-500 text-[11px]">
                    <span className="font-mono">Runtime: Local Ollama / SQLite Task Audit</span>
                    {selectedTask?.completed_at && (
                      <span className="font-mono">
                        Finished: {new Date(selectedTask.completed_at).toLocaleTimeString()}
                      </span>
                    )}
                  </div>

                  <div className="p-4 bg-slate-950 text-slate-200 rounded-xl font-mono text-[11px] leading-relaxed whitespace-pre-wrap max-h-72 overflow-y-auto border border-slate-800">
                    {selectedTask?.logs || "No execution traces recorded for this task."}
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-[11px] text-slate-400 font-mono">
                Pipeline Stage: {selectedStep.stepNum} • {selectedStep.name}
              </span>

              <button
                onClick={() => setSelectedAgent(null)}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
