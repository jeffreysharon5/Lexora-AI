import React, { useState } from 'react';
import { 
  Scale, 
  BookOpen, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  ShieldAlert, 
  Copy, 
  Check, 
  Download, 
  ChevronDown, 
  ChevronUp, 
  HelpCircle,
  AlertCircle,
  ShieldCheck,
  Split,
  FileCheck
} from 'lucide-react';
import type { StructuredArgument } from '../services/api';
import { normalizeArgument } from '../utils/argumentHelper';
import { useToast } from '../context/ToastContext';

interface ArgumentCardProps {
  argument: StructuredArgument;
  index: number;
  caseType?: string;
  uploadedDocNames?: string[];
  onInspectDocument?: (docName: string) => void;
}

export const ArgumentCard: React.FC<ArgumentCardProps> = ({
  argument,
  index,
  caseType,
  uploadedDocNames = [],
  onInspectDocument,
}) => {
  const { showSuccess } = useToast();
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  const norm = normalizeArgument(argument, caseType, uploadedDocNames);

  const getVerificationBadge = (status?: string) => {
    switch (status) {
      case 'Verified':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Verified
          </span>
        );
      case 'Partially Supported':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
            Partially Supported
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            Needs Review
          </span>
        );
    }
  };

  const getPerspectiveBadge = (perspective: string) => {
    const isDefenseOrResp = /respondent|defense|accused/i.test(perspective);
    return (
      <span
        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
          isDefenseOrResp
            ? 'bg-amber-50 text-amber-800 border-amber-200'
            : 'bg-indigo-50 text-indigo-700 border-indigo-200'
        }`}
      >
        <Scale className="w-3 h-3" />
        {perspective}
      </span>
    );
  };

  const handleCopy = () => {
    const text = `
ARGUMENT ${index + 1}: ${norm.claim_title}
Perspective: ${norm.perspective}
Verification: ${norm.verification_status}

1. WHAT HAPPENED:
${norm.what_happened}

2. RELEVANT LAW:
${norm.legal_source} ${norm.statute ? `(${norm.statute})` : ''}
Citations: ${(norm.citations || []).join(', ') || 'N/A'}

3. WHY IT IS RELEVANT:
${norm.why_relevant}

4. AI-GENERATED LEGAL ARGUMENT:
${norm.potential_argument}

5. SUPPORTING EVIDENCE:
${norm.supporting_evidence?.map((e) => `- ${e.document}: ${e.detail}`).join('\n') || 'None'}

6. CONTRADICTING EVIDENCE:
${norm.contradicting_evidence?.map((e) => `- ${e.document}: ${e.detail}`).join('\n') || 'None'}

7. COUNTERARGUMENT & RESOLUTION:
- Counterargument: ${norm.counterargument?.possible_counterargument || 'N/A'}
- Resolution Needed: ${norm.counterargument?.resolution_needed || 'N/A'}
- Uncertainty: ${norm.uncertainty_level} (${norm.uncertainty_note || 'None'})

Notice: AI-generated legal analysis. Requires qualified human legal counsel verification.
    `.trim();

    navigator.clipboard.writeText(text);
    setCopied(true);
    showSuccess('Argument Copied', 'Full argument structure copied to clipboard.');
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExport = () => {
    const md = `
# LEXORA ARGUMENT INTEL BRIEF: ARG-0${index + 1}
**Claim:** ${norm.claim_title}  
**Perspective:** ${norm.perspective}  
**Audit Verification:** ${norm.verification_status}  

---

### 1. Factual Summary (What Happened)
${norm.what_happened}

### 2. Relevant Statutory Authority
**Provision:** ${norm.legal_source}  
**Statute:** ${norm.statute || 'Indian Law'}  
**Precedents:** ${(norm.citations || []).join(', ') || 'Statutory authority'}

### 3. Legal Nexus (Why Relevant)
${norm.why_relevant}

### 4. Formulated Argument Contention
${norm.potential_argument}

### 5. Supporting Documentary Evidence
${norm.supporting_evidence?.map((e) => `- **${e.document}**: ${e.detail}`).join('\n')}

### 6. Contradicting Evidence & Evidentiary Omissions
${norm.contradicting_evidence?.map((e) => `- **${e.document}**: ${e.detail}`).join('\n')}

### 7. Counterargument Analysis
- **Primary Argument:** ${norm.counterargument?.primary_argument}
- **Opposing Contention:** ${norm.counterargument?.possible_counterargument}
- **Evidentiary Basis of Counterargument:** ${(norm.counterargument?.evidence_supporting_counterargument || []).join('; ')}
- **Information Needed to Resolve:** ${norm.counterargument?.resolution_needed}

### 8. Uncertainty & Risk Level
**Level:** ${norm.uncertainty_level}  
**Caution:** ${norm.uncertainty_note}

---
*Notice: Prepared by LEXORA Autonomous Legal Multi-Agent Engine. Final judgment rests with certified human legal counsel.*
    `.trim();

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Argument_${index + 1}_${norm.perspective.replace(/[^a-zA-Z]/g, '')}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showSuccess('Argument Exported', `Downloaded Markdown brief for ARG-0${index + 1}.`);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition-all overflow-hidden">
      {/* Top Header Row */}
      <div className="p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/40">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-200">
            ARG-0{index + 1}
          </span>
          <h3 className="font-bold text-base text-slate-900 tracking-tight">
            {norm.claim_title}
          </h3>
          {getPerspectiveBadge(norm.perspective)}
          {getVerificationBadge(norm.verification_status)}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-end md:self-auto">
          <button
            onClick={handleCopy}
            title="Copy argument to clipboard"
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            onClick={handleExport}
            title="Export argument to Markdown"
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            title={isExpanded ? 'Collapse card' : 'Expand card'}
            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 hover:text-slate-900 transition cursor-pointer"
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Expandable Body */}
      {isExpanded && (
        <div className="p-6 space-y-6 text-sm">
          {/* Section 1: What Happened? */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
              1. What Happened? (Factual Summary)
            </span>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 leading-relaxed font-sans">
              {norm.what_happened}
            </div>
          </div>

          {/* Section 2: Relevant Law & Why It Is Relevant (2 Columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Relevant Law */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider block flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                <span>2. Relevant Law & Authority</span>
              </span>
              <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100/90 text-xs space-y-2 h-[calc(100%-24px)] flex flex-col justify-between">
                <div>
                  <div className="font-bold text-sm text-indigo-950">
                    {norm.legal_source}
                  </div>
                  {norm.statute && (
                    <div className="text-indigo-700 text-xs mt-0.5 font-medium">
                      {norm.statute}
                    </div>
                  )}
                </div>

                {norm.citations && norm.citations.length > 0 && (
                  <div className="pt-2 border-t border-indigo-100/80 flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-indigo-900">Precedents:</span>
                    {norm.citations.map((c, i) => (
                      <span
                        key={i}
                        className="bg-white/90 text-indigo-900 px-2 py-0.5 rounded text-[11px] font-mono border border-indigo-200/70"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Why It Is Relevant */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                <span>3. Why It Is Relevant</span>
              </span>
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed h-[calc(100%-24px)]">
                {norm.why_relevant}
              </div>
            </div>
          </div>

          {/* Section 4: AI-Generated Argument */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5 text-indigo-600" />
              <span>4. AI-Generated Argument Contention</span>
            </span>
            <div className="p-4.5 rounded-xl bg-slate-900 text-slate-100 shadow-2xs space-y-2">
              <p className="text-sm leading-relaxed font-sans font-medium text-slate-50">
                "{norm.potential_argument}"
              </p>
              <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-2 flex items-center justify-between">
                <span>Formulated strictly via legal deduction • Perspective: {norm.perspective}</span>
                <span className="text-indigo-400 font-mono">Deductive Synthesis</span>
              </div>
            </div>
          </div>

          {/* Section 5: Supporting Evidence vs Contradicting Evidence */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Supporting Evidence */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>5. Supporting Evidence</span>
                </span>
                <span className="text-[11px] text-slate-400 font-medium">
                  {norm.supporting_evidence?.length || 0} reference(s)
                </span>
              </div>

              <div className="space-y-2">
                {norm.supporting_evidence?.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => onInspectDocument?.(item.document)}
                    className="p-3 bg-emerald-50/40 hover:bg-emerald-50/80 border border-emerald-200/80 rounded-lg text-xs transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-emerald-950 group-hover:text-emerald-700">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span className="font-mono underline">{item.document}</span>
                    </div>
                    <p className="text-emerald-800 text-[11px] mt-1 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Contradicting Evidence */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-800 uppercase tracking-wider flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                  <span>6. Contradicting Evidence / Omissions</span>
                </span>
                <span className="text-[11px] text-slate-400 font-medium">
                  {norm.contradicting_evidence?.length || 0} point(s)
                </span>
              </div>

              <div className="space-y-2">
                {norm.contradicting_evidence?.map((item, idx) => (
                  <div
                    key={idx}
                    onClick={() => onInspectDocument?.(item.document)}
                    className="p-3 bg-rose-50/40 hover:bg-rose-50/80 border border-rose-200/80 rounded-lg text-xs transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-rose-950 group-hover:text-rose-700">
                      <FileText className="w-3.5 h-3.5 text-rose-600 flex-shrink-0" />
                      <span className="font-mono underline">{item.document}</span>
                    </div>
                    <p className="text-rose-800 text-[11px] mt-1 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Section 7: Counterargument Analysis & Conflict Resolution */}
          {norm.counterargument && (
            <div className="p-4.5 rounded-xl bg-amber-50/50 border border-amber-200/90 space-y-3">
              <div className="flex items-center gap-2">
                <Split className="w-4 h-4 text-amber-600" />
                <h4 className="font-bold text-xs uppercase tracking-wider text-amber-950">
                  7. Counterargument Analysis & Conflict Resolution
                </h4>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <span className="font-semibold text-amber-900 block">Anticipated Counterargument:</span>
                  <p className="text-amber-800 leading-relaxed font-sans">
                    {norm.counterargument.possible_counterargument}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="font-semibold text-amber-900 block">Information Needed to Resolve:</span>
                  <p className="text-amber-800 leading-relaxed font-sans">
                    {norm.counterargument.resolution_needed}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Section 8: Uncertainty & Evidentiary Caution */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-800">Uncertainty Assessment:</span>
                <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-200 text-slate-800">
                  {norm.uncertainty_level} Risk
                </span>
              </div>
              <p className="text-slate-500 text-[11px]">
                {norm.uncertainty_note}
              </p>
            </div>

            <div className="text-[11px] text-slate-400 italic">
              Verification State: {norm.verification_status}
            </div>
          </div>

          {/* Human Review Notice */}
          <div className="p-3.5 rounded-xl bg-slate-100/80 border border-slate-200 text-slate-600 text-xs flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-slate-500 flex-shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <strong className="text-slate-800">Human Legal Counsel Review Required:</strong> This analysis is synthesized by LEXORA’s local multi-agent legal engine for analytical assistance. Evidentiary records and citations must be verified by a qualified advocate prior to court submission.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
