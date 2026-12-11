import React, { useState } from 'react';
import { 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  BookOpen, 
  GitFork, 
  FileCheck,
  ExternalLink
} from 'lucide-react';
import type { StructuredArgument } from '../services/api';
import { normalizeArgument } from '../utils/argumentHelper';

interface ArgumentEvidenceMapProps {
  argumentsList: StructuredArgument[];
  caseType?: string;
  uploadedDocNames?: string[];
  onInspectDocument?: (docName: string) => void;
}

export const ArgumentEvidenceMap: React.FC<ArgumentEvidenceMapProps> = ({
  argumentsList,
  caseType,
  uploadedDocNames = [],
  onInspectDocument,
}) => {
  const [selectedArgIdx, setSelectedArgIdx] = useState<number>(0);

  if (argumentsList.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
        No structured arguments available for evidence mapping.
      </div>
    );
  }

  const currentRaw = argumentsList[selectedArgIdx] || argumentsList[0];
  const arg = normalizeArgument(currentRaw, caseType, uploadedDocNames);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-6">
      {/* Header and Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <GitFork className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-base text-slate-900">
              Argument ↔ Evidence Relationship Map
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Interactive visual provenance linking deductive legal arguments to real uploaded case files and factual assertions.
          </p>
        </div>

        {/* Argument Selector Pill Dropdown / Tabs */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Select Contention:
          </span>
          {argumentsList.map((a, i) => (
            <button
              key={i}
              onClick={() => setSelectedArgIdx(i)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                selectedArgIdx === i
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span>ARG-0{i + 1}</span>
              <span className="truncate max-w-[120px] font-normal text-[11px] opacity-90 hidden sm:inline">
                {a.claim_title}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Visual Tree Canvas */}
      <div className="p-6 bg-slate-50/60 rounded-xl border border-slate-200/80 space-y-8 font-sans">
        {/* ROOT NODE: The Legal Argument */}
        <div className="max-w-2xl mx-auto">
          <div className="p-5 bg-white rounded-xl border-2 border-indigo-500 shadow-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                ARG-0{selectedArgIdx + 1} ({arg.perspective})
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {arg.verification_status}
              </span>
            </div>
            <h4 className="font-bold text-base text-slate-900">
              {arg.claim_title}
            </h4>
            <p className="text-xs text-slate-600 italic">
              "{arg.potential_argument}"
            </p>
          </div>

          {/* Stem downwards */}
          <div className="w-0.5 h-8 bg-indigo-300 mx-auto"></div>
        </div>

        {/* BRANCHES GRID: Supporting, Contradicting, Statutory Nexus */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {/* BRANCH 1: Supporting Evidence */}
          <div className="space-y-4">
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Supporting Evidence</span>
              </div>
              <p className="text-[11px] text-emerald-700 mt-0.5">Real documents & verified entries</p>
            </div>

            {/* Tree items */}
            <div className="space-y-3">
              {arg.supporting_evidence?.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => onInspectDocument?.(item.document)}
                  className="p-3.5 bg-white rounded-xl border border-emerald-200 hover:border-emerald-400 hover:shadow-xs transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-emerald-900 group-hover:text-emerald-700">
                    <span className="flex items-center gap-1.5 font-mono truncate">
                      <FileCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span className="truncate">{item.document}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* BRANCH 2: Contradicting Evidence & Omissions */}
          <div className="space-y-4">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-900 uppercase tracking-wider">
                <AlertCircle className="w-4 h-4 text-rose-600" />
                <span>Contradicting / Gaps</span>
              </div>
              <p className="text-[11px] text-rose-700 mt-0.5">Conflicting points & missing proofs</p>
            </div>

            {/* Tree items */}
            <div className="space-y-3">
              {arg.contradicting_evidence?.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => onInspectDocument?.(item.document)}
                  className="p-3.5 bg-white rounded-xl border border-rose-200 hover:border-rose-400 hover:shadow-xs transition cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-rose-900 group-hover:text-rose-700">
                    <span className="flex items-center gap-1.5 font-mono truncate">
                      <FileText className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      <span className="truncate">{item.document}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-600" />
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* BRANCH 3: Statutory Authority Nexus */}
          <div className="space-y-4">
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-900 uppercase tracking-wider">
                <BookOpen className="w-4 h-4 text-indigo-600" />
                <span>Statutory Authority</span>
              </div>
              <p className="text-[11px] text-indigo-700 mt-0.5">Verified Indian legal provisions</p>
            </div>

            <div className="p-3.5 bg-white rounded-xl border border-indigo-200 space-y-2">
              <div className="text-xs font-bold text-indigo-950">
                {arg.legal_source}
              </div>
              {arg.statute && (
                <div className="text-[11px] font-medium text-indigo-700">
                  {arg.statute}
                </div>
              )}
              {arg.citations && arg.citations.length > 0 && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1">
                  {arg.citations.map((c, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-mono border border-slate-200"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
