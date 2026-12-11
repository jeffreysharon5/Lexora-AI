import React, { useState, useRef } from 'react';
import { 
  Upload, 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw,
  FileCheck
} from 'lucide-react';
import { uploadDocument, triggerCaseAnalysis } from '../services/api';
import type { EvidenceGapItem } from '../services/api';
import { useToast } from '../context/ToastContext';

interface AddEvidenceModalProps {
  isOpen: boolean;
  caseId: string;
  gapItem?: EvidenceGapItem | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const AddEvidenceModal: React.FC<AddEvidenceModalProps> = ({
  isOpen,
  caseId,
  gapItem,
  onClose,
  onSuccess
}) => {
  const { showSuccess, showError } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [stageText, setStageText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleSubmit = async () => {
    if (!selectedFile) {
      showError('No File Selected', 'Please choose an evidentiary document to upload.');
      return;
    }

    setIsSubmitting(true);
    setStageText('Uploading evidentiary document to case repository...');

    try {
      // 1. Upload document
      await uploadDocument(caseId, selectedFile);
      
      // 2. Trigger multi-agent pipeline re-analysis
      setStageText('Initiating multi-agent re-analysis across all intelligence agents...');
      await triggerCaseAnalysis(caseId);

      showSuccess(
        'Evidence Uploaded',
        `"${selectedFile.name}" attached. Re-analyzing case to evaluate updated facts and resolve evidence gaps.`
      );
      
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Failed to upload evidence and trigger analysis:', err);
      showError('Upload Failed', err.message || 'Unable to upload evidence and re-trigger analysis.');
    } finally {
      setIsSubmitting(false);
      setStageText('');
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 text-indigo-700 rounded-lg border border-indigo-200">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Attach Case Evidence & Re-Analyze
              </h3>
              <p className="text-xs text-slate-500">
                Upload primary documentation to substantiate facts and resolve evidence gaps
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg transition disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Target Gap Highlight Banner if opened from a specific gap */}
          {gapItem && (
            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>Target Evidentiary Requirement:</span>
              </div>
              <p className="text-xs text-amber-900 font-semibold pl-6">
                {gapItem.title}
              </p>
              {gapItem.why_matters && (
                <p className="text-[11px] text-amber-800 leading-relaxed pl-6">
                  <span className="font-semibold">Why this matters: </span>
                  {gapItem.why_matters}
                </p>
              )}
            </div>
          )}

          {/* Upload Dropzone */}
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition flex flex-col items-center justify-center space-y-3 ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50'
                : selectedFile
                ? 'border-emerald-300 bg-emerald-50/30'
                : 'border-slate-200 hover:border-indigo-400 hover:bg-slate-50/60'
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".pdf,.docx,.txt"
              className="hidden"
            />

            {selectedFile ? (
              <>
                <div className="p-3 bg-emerald-100 text-emerald-700 rounded-full">
                  <FileCheck className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-800 break-all">
                    {selectedFile.name}
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {(selectedFile.size / 1024).toFixed(1)} KB • Click or drop another file to replace
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 bg-slate-100 text-slate-500 rounded-full">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-800">
                    Click to select file or drag and drop here
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Accepts PDF, DOCX, or TXT documents (Certificates, Bank Statements, Covenants)
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Workflow Notice */}
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-1.5">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
              <span>Autonomous Multi-Agent Re-Analysis</span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Upon upload, LEXORA automatically triggers the full pipeline:
              Document Entity Extraction $\rightarrow$ Evidence Timeline & Gap Audit $\rightarrow$ Legal Research $\rightarrow$ Argument Formulation $\rightarrow$ Verifier Audit $\rightarrow$ Report Generation.
            </p>
          </div>

          {/* Progress / Status banner */}
          {isSubmitting && (
            <div className="p-3.5 rounded-lg bg-blue-50 border border-blue-200 text-xs text-blue-800 flex items-center gap-2.5">
              <RefreshCw className="w-4 h-4 animate-spin text-blue-600 flex-shrink-0" />
              <span className="font-medium">{stageText}</span>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!selectedFile || isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Processing & Re-analyzing...</span>
              </>
            ) : (
              <>
                <Upload className="w-3.5 h-3.5" />
                <span>Upload & Re-analyze</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
