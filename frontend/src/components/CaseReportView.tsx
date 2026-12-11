import React, { useState, useEffect } from 'react';
import { 
  Download, 
  ArrowLeft, 
  Scale, 
  CheckCircle2, 
  AlertTriangle, 
  Clock, 
  Printer, 
  HelpCircle,
  ShieldCheck,
  ShieldAlert,
  Calendar
} from 'lucide-react';
import { fetchCaseReport } from '../services/api';
import type { CaseReport } from '../services/api';

interface CaseReportViewProps {
  caseId: string;
  onBackToWorkspace: () => void;
}

export const CaseReportView: React.FC<CaseReportViewProps> = ({ caseId, onBackToWorkspace }) => {
  const [report, setReport] = useState<CaseReport | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadReport = async () => {
      try {
        const data = await fetchCaseReport(caseId);
        setReport(data);
      } catch (err: any) {
        setError(err.message || 'Report not available yet');
      } finally {
        setLoading(false);
      }
    };
    loadReport();
  }, [caseId]);

  const handlePrint = () => {
    window.print();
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
${report.evidence_gaps.map(g => {
  const isObj = typeof g === 'object' && g !== null;
  const title = isObj ? g.title : String(g);
  const resolved = isObj ? Boolean(g.resolved) : false;
  const resolvedBy = isObj ? g.resolved_by_doc : null;
  return resolved ? `- [x] ${title} (Resolved by ${resolvedBy || 'record'})` : `- [ ] ${title}`;
}).join('\n')}

## 6. POTENTIAL LEGAL ARGUMENTS
${report.arguments.map(a => `### ${a.claim_title} (${a.perspective})\n- **FACT:** ${a.fact}\n- **LEGAL SOURCE:** ${a.legal_source}\n- **REASONING:** ${a.reasoning}\n- **POTENTIAL ARGUMENT:** ${a.potential_argument}`).join('\n\n')}

## 7. VERIFICATION AUDIT & UNCERTAINTIES
Status: ${report.verification.verification_state}
${report.uncertainties.map(u => `- Caution: ${u}`).join('\n')}

---
Notice: Autonomous prototype report prepared by LEXORA. Final judgment rests with human legal counsel.
    `.trim();

    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `LEXORA_Report_${caseId.slice(0, 8)}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-slate-500">
        <Clock className="w-8 h-8 animate-spin mx-auto text-indigo-600 mb-3" />
        <p className="text-sm font-medium">Generating formatted case intelligence report...</p>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="p-16 text-center text-slate-500 space-y-4">
        <AlertTriangle className="w-10 h-10 mx-auto text-amber-500" />
        <h3 className="text-lg font-bold text-slate-800">Case Report Not Ready</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          {error || 'The multi-agent workflow must finish analysis before the final report is compiled.'}
        </p>
        <button
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Workspace</span>
        </button>
      </div>
    );
  }

  const getVerificationBadge = (state: string) => {
    switch (state) {
      case 'Verified':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Verified by Statutory RAG
          </span>
        );
      case 'Partially Supported':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-300">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            Partially Supported (Evidentiary Gaps)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-300">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Needs Senior Counsel Review
          </span>
        );
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Top Action Header */}
      <div className="flex items-center justify-between no-print">
        <button
          onClick={onBackToWorkspace}
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Workspace</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print</span>
          </button>

          <button
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Case Report</span>
          </button>
        </div>
      </div>

      {/* Formal Legal Document Sheet */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-8 md:p-12 space-y-8 font-sans print:shadow-none print:border-none print:p-0">
        {/* Document Header */}
        <div className="border-b border-slate-200 pb-6 space-y-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-900 text-white rounded-xl">
                <Scale className="w-6 h-6" />
              </div>
              <div>
                <span className="font-bold text-lg text-slate-900 tracking-tight">LEXORA</span>
                <span className="text-xs block text-slate-500 font-medium">
                  Legal Case Intelligence & Workflow System
                </span>
              </div>
            </div>

            <div className="text-right">
              {getVerificationBadge(report.verification.verification_state)}
              <div className="text-xs text-slate-400 mt-1">
                Ref: {report.case_id.slice(0, 8).toUpperCase()} • {new Date(report.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>

          <div className="pt-2">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              {report.case_meta.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1 font-medium">
              <span>Jurisdiction: {report.case_meta.jurisdiction || 'High Court of Delhi'}</span>
              <span>•</span>
              <span>Classification: {report.case_meta.case_type || 'Civil / Criminal'}</span>
              {report.case_meta.case_number && (
                <>
                  <span>•</span>
                  <span>Case No: {report.case_meta.case_number}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* 1. CASE SUMMARY */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
            1. Case Summary
          </h2>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed">
            {report.summary}
          </div>
        </section>

        {/* 2. KEY LEGAL ISSUES */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
            2. Key Legal Issues Formulated
          </h2>
          <div className="space-y-2">
            {report.key_issues.map((issue, idx) => (
              <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700">
                <span className="font-mono font-bold text-indigo-600 flex-shrink-0">
                  {idx + 1}.
                </span>
                <span className="leading-relaxed">{issue}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 3. RELEVANT LEGAL SOURCES & RAG PROVISIONS */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
            3. Relevant Legal Sources & Statutory Authorities
          </h2>
          <div className="grid grid-cols-1 gap-3">
            {report.legal_sources.map((src, idx) => (
              <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-xs text-indigo-900">
                    {src.section}
                  </div>
                  {src.verified ? (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Verified Statutory Source
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      Unverified / Model Memory
                    </span>
                  )}
                </div>

                <div className="text-xs font-semibold text-slate-800">
                  {src.title} • <span className="text-slate-500 font-normal">{src.statute}</span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/60 font-serif">
                  "{src.relevant_passage}"
                </p>

                {src.citations && src.citations.length > 0 && (
                  <div className="text-[11px] text-slate-500 pt-1">
                    <span className="font-semibold text-slate-700">Precedent Authorities: </span>
                    <span>{src.citations.join('; ')}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 4. EVIDENCE TIMELINE */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
            4. Chronological Evidence Timeline
          </h2>
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 uppercase font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 w-36">Date</th>
                  <th className="px-4 py-3">Material Event</th>
                  <th className="px-4 py-3 w-48">Source Document</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {report.timeline.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-medium text-slate-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.date}</span>
                    </td>
                    <td className="px-4 py-3 leading-relaxed">{item.event}</td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-[11px]">
                      {item.source_document}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. EVIDENCE GAPS */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-600"></span>
            5. Evidentiary Gaps & Missing Documentation
          </h2>
          <div className="space-y-2">
            {report.evidence_gaps.map((gap, idx) => {
              const isObj = typeof gap === 'object' && gap !== null;
              const title = isObj ? gap.title : String(gap);
              const resolved = isObj ? gap.resolved : false;
              const resolvedBy = isObj ? gap.resolved_by_doc : null;

              return (
                <div 
                  key={idx} 
                  className={`p-3 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                    resolved 
                      ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900' 
                      : 'bg-amber-50/60 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {resolved ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    )}
                    <span className="font-medium">{title}</span>
                  </div>
                  {resolved && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 flex-shrink-0">
                      ✓ Resolved ({resolvedBy || 'Document'})
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. POTENTIAL LEGAL ARGUMENTS */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
            6. Potential Legal Arguments (Fact-Law-Reasoning Separation)
          </h2>
          <div className="space-y-4">
            {report.arguments.map((arg, idx) => (
              <div key={idx} className="p-5 rounded-xl border border-slate-200 bg-white space-y-3 shadow-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="font-bold text-xs text-slate-900">
                    {arg.claim_title}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                    Perspective: {arg.perspective}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-1">
                    <span className="font-bold text-slate-700 block uppercase text-[10px] tracking-wider">
                      Factual Premise (Documented)
                    </span>
                    <p className="text-slate-600 leading-relaxed">{arg.fact}</p>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/60 space-y-1">
                    <span className="font-bold text-indigo-700 block uppercase text-[10px] tracking-wider">
                      Statutory Authority / Legal Source
                    </span>
                    <p className="text-slate-800 font-medium leading-relaxed">{arg.legal_source}</p>
                  </div>
                </div>

                <div className="p-3 bg-indigo-50/50 rounded-lg border border-indigo-100 space-y-1 text-xs">
                  <span className="font-bold text-indigo-900 block uppercase text-[10px] tracking-wider">
                    Deductive Reasoning
                  </span>
                  <p className="text-slate-700 leading-relaxed">{arg.reasoning}</p>
                </div>

                <div className="p-3 bg-slate-900 text-slate-100 rounded-lg space-y-1 text-xs">
                  <span className="font-bold text-indigo-400 block uppercase text-[10px] tracking-wider">
                    Potential Argument Formulation
                  </span>
                  <p className="leading-relaxed">{arg.potential_argument}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 7. VERIFICATION AUDIT & UNCERTAINTIES */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-slate-700"></span>
            7. Important Uncertainties & Human Review Notice
          </h2>

          <div className="space-y-2">
            {report.uncertainties.map((u, idx) => (
              <div key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                <HelpCircle className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0 mt-0.5" />
                <span className="leading-relaxed">{u}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Mandatory Counsel Disclaimer Footer */}
        <div className="pt-6 border-t border-slate-200 text-xs text-slate-500 space-y-1.5 bg-slate-50/60 p-4 rounded-xl">
          <div className="font-bold text-slate-700 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Statutory Notice & Human Review Requirement</span>
          </div>
          <p className="leading-relaxed">
            This intelligence report was autonomously synthesized by LEXORA as an advisory decision-support artifact. 
            <strong>LEXORA is not a replacement for an advocate or lawyer.</strong> 
            All citations, evidentiary assumptions, and procedural remedies must be personally verified and affirmed by certified legal counsel prior to formal submission before any court or judicial tribunal.
          </p>
        </div>
      </div>
    </div>
  );
};
