import React from 'react';
import { 
  BookOpen, 
  FileCheck, 
  AlertTriangle, 
  Split, 
  CheckCircle2 
} from 'lucide-react';
import type { StructuredArgument } from '../services/api';
import { normalizeArgument } from '../utils/argumentHelper';

interface ArgumentSideBySideViewProps {
  argumentsList: StructuredArgument[];
  caseType?: string;
  uploadedDocNames?: string[];
  onInspectDocument?: (docName: string) => void;
}

export const ArgumentSideBySideView: React.FC<ArgumentSideBySideViewProps> = ({
  argumentsList,
  caseType,
  uploadedDocNames = [],
  onInspectDocument,
}) => {
  const typeLower = (caseType || '').toLowerCase();
  const isCivil = /commercial|contract|civil|nclt|damages|cheque|arbitration|company|consumer|corporate/.test(
    typeLower
  );

  const termA = isCivil ? 'Claimant' : 'Prosecution';
  const termB = isCivil ? 'Respondent' : 'Accused / Defense';

  // Find or normalize arguments for each perspective
  const sideAArgs = argumentsList.filter((a) =>
    new RegExp(termA + '|prosecution|claimant', 'i').test(a.perspective || '')
  );
  const sideBArgs = argumentsList.filter((a) =>
    new RegExp(termB + '|accused|defense|respondent', 'i').test(a.perspective || '')
  );

  // If no split found, fallback to first as Side A and second as Side B
  const rawA = sideAArgs[0] || argumentsList[0];
  const rawB = sideBArgs[0] || argumentsList[1] || argumentsList[0];

  const argA = rawA ? normalizeArgument(rawA, caseType, uploadedDocNames) : null;
  const argB = rawB ? normalizeArgument(rawB, caseType, uploadedDocNames) : null;

  if (!argA || !argB) {
    return (
      <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
        Insufficient argument perspectives generated for comparative side-by-side view.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Split className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-base text-slate-900">
              Comparative Perspective Analysis ({termA} vs. {termB})
            </h3>
          </div>
          <p className="text-xs text-slate-500">
            Deductive juxtaposition of competing legal interpretations, evidentiary foundations, and critical uncertainties.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
            {termA}
          </span>
          <span className="text-slate-400 font-bold">VS</span>
          <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
            {termB}
          </span>
        </div>
      </div>

      {/* Side-by-Side Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* COLUMN A: Claimant / Prosecution */}
        <div className="bg-white rounded-xl border-2 border-indigo-200 shadow-xs p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-5">
            {/* Header */}
            <div className="border-b border-indigo-100 pb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                <h4 className="font-bold text-sm text-indigo-950 uppercase tracking-wider">
                  Perspective: {termA}
                </h4>
              </div>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                {argA.verification_status}
              </span>
            </div>

            {/* 1. Position & Primary Contention */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Primary Contention & Position
              </span>
              <div className="p-4 rounded-xl bg-indigo-50/50 border border-indigo-100 space-y-1">
                <div className="font-bold text-sm text-indigo-950">
                  {argA.claim_title}
                </div>
                <p className="text-xs text-indigo-900 leading-relaxed font-sans mt-1">
                  "{argA.potential_argument}"
                </p>
              </div>
            </div>

            {/* 2. Supporting Evidence */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Supporting Evidence Records</span>
              </span>
              <div className="space-y-2">
                {argA.supporting_evidence?.map((item, i) => (
                  <div
                    key={i}
                    onClick={() => onInspectDocument?.(item.document)}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs hover:border-indigo-300 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="font-mono underline">{item.document}</span>
                    </div>
                    <p className="text-slate-600 text-[11px] mt-1">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Relevant Legal Sources & Citations */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                <span>Statutory Authority & Precedents</span>
              </span>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="font-bold text-slate-900">{argA.legal_source}</div>
                {argA.citations && argA.citations.length > 0 && (
                  <div className="text-[11px] text-slate-600 font-mono">
                    Citation: {argA.citations.join(', ')}
                  </div>
                )}
              </div>
            </div>

            {/* 4. Potential Counterargument */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block flex items-center gap-1">
                <Split className="w-3.5 h-3.5 text-amber-600" />
                <span>Potential Counterargument from {termB}</span>
              </span>
              <div className="p-3.5 rounded-lg bg-amber-50/60 border border-amber-200 text-xs text-amber-900 leading-relaxed font-sans">
                {argA.counterargument?.possible_counterargument}
              </div>
            </div>
          </div>

          {/* 5. Important Uncertainty */}
          <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Evidentiary Vulnerability:</span>
            </span>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              {argA.uncertainty_note}
            </p>
          </div>
        </div>

        {/* COLUMN B: Respondent / Defense */}
        <div className="bg-white rounded-xl border-2 border-amber-200 shadow-xs p-6 space-y-6 flex flex-col justify-between">
          <div className="space-y-5">
            {/* Header */}
            <div className="border-b border-amber-100 pb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-600"></span>
                <h4 className="font-bold text-sm text-amber-950 uppercase tracking-wider">
                  Perspective: {termB}
                </h4>
              </div>
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                {argB.verification_status}
              </span>
            </div>

            {/* 1. Position & Primary Contention */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Primary Contention & Position
              </span>
              <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-100 space-y-1">
                <div className="font-bold text-sm text-amber-950">
                  {argB.claim_title}
                </div>
                <p className="text-xs text-amber-900 leading-relaxed font-sans mt-1">
                  "{argB.potential_argument}"
                </p>
              </div>
            </div>

            {/* 2. Supporting Evidence */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Supporting Evidence Records</span>
              </span>
              <div className="space-y-2">
                {argB.supporting_evidence?.map((item, i) => (
                  <div
                    key={i}
                    onClick={() => onInspectDocument?.(item.document)}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200/80 text-xs hover:border-amber-300 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                      <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="font-mono underline">{item.document}</span>
                    </div>
                    <p className="text-slate-600 text-[11px] mt-1">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Relevant Legal Sources & Citations */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                <span>Statutory Authority & Precedents</span>
              </span>
              <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="font-bold text-slate-900">{argB.legal_source}</div>
                {argB.citations && argB.citations.length > 0 && (
                  <div className="text-[11px] text-slate-600 font-mono">
                    Citation: {argB.citations.join(', ')}
                  </div>
                )}
              </div>
            </div>

            {/* 4. Potential Counterargument */}
            <div className="space-y-1.5">
              <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider block flex items-center gap-1">
                <Split className="w-3.5 h-3.5 text-indigo-600" />
                <span>Potential Counterargument from {termA}</span>
              </span>
              <div className="p-3.5 rounded-lg bg-indigo-50/60 border border-indigo-200 text-xs text-indigo-950 leading-relaxed font-sans">
                {argB.counterargument?.possible_counterargument}
              </div>
            </div>
          </div>

          {/* 5. Important Uncertainty */}
          <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs space-y-1">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>Evidentiary Vulnerability:</span>
            </span>
            <p className="text-slate-600 text-[11px] leading-relaxed">
              {argB.uncertainty_note}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
