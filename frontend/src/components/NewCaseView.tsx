import React, { useState } from 'react';
import { 
  Upload, 
  FileText, 
  Trash2, 
  CheckCircle2, 
  Play, 
  FileCheck
} from 'lucide-react';
import { createCase, uploadDocument, triggerCaseAnalysis } from '../services/api';
import { useToast } from '../context/ToastContext';

interface NewCaseViewProps {
  onCaseCreated: (caseId: string) => void;
  onCancel: () => void;
}

interface UploadedFileEntry {
  file: File;
  name: string;
  size: number;
  type: string;
  status: 'pending' | 'uploading' | 'ready' | 'error';
  error?: string;
}

export const NewCaseView: React.FC<NewCaseViewProps> = ({ onCaseCreated, onCancel }) => {
  const { showSuccess, showError, showWarning, showInfo } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [jurisdiction, setJurisdiction] = useState('High Court of Delhi');
  const [caseType, setCaseType] = useState('Criminal Breach of Trust & Cheating');
  const [caseNumber, setCaseNumber] = useState('');
  const [files, setFiles] = useState<UploadedFileEntry[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const selected = Array.from(e.target.files);
    
    const newEntries: UploadedFileEntry[] = selected.map(f => ({
      file: f,
      name: f.name,
      size: f.size,
      type: f.name.split('.').pop()?.toUpperCase() || 'FILE',
      status: 'ready'
    }));

    setFiles(prev => [...prev, ...newEntries]);
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, idx) => idx !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      showWarning('Incomplete Case Details', 'Please provide both a Case Title and Case Description.');
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Create case in SQLite
      const created = await createCase({
        title,
        description,
        jurisdiction,
        case_type: caseType,
        case_number: caseNumber || undefined
      });
      showSuccess('Case Created', 'The legal matter has been added to your case registry.');

      // 2. Upload attached documents
      if (files.length > 0) {
        showInfo('Ingesting Evidence', `Uploading ${files.length} document(s) for case indexing...`);
      }
      for (const entry of files) {
        try {
          await uploadDocument(created.id, entry.file);
          showSuccess('Document Uploaded', `${entry.name} attached and indexed.`);
        } catch (err: any) {
          showError('Document Upload Failed', `Could not upload ${entry.name}: ${err.message}`);
        }
      }

      // 3. Trigger autonomous agent analysis
      await triggerCaseAnalysis(created.id);
      showInfo('Analysis Started', 'Autonomous multi-agent legal workflow triggered.');

      // 4. Open case workspace
      onCaseCreated(created.id);
    } catch (err: any) {
      showError('Case Creation Failed', err.message || 'Unable to initialize case. Check local engine connection.');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          New Legal Matter Intake
        </h1>
        <p className="text-slate-600 text-sm mt-1">
          Record case particulars and attach documentary evidence for autonomous multi-agent analysis.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Case Particulars Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-5">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
            Case Particulars
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Case Title / Parties <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Apex Capital Ventures vs. Singhania Logistics & Ors."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Jurisdiction / Court
              </label>
              <select
                value={jurisdiction}
                onChange={e => setJurisdiction(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-white"
              >
                <option value="High Court of Delhi">High Court of Delhi</option>
                <option value="Supreme Court of India">Supreme Court of India</option>
                <option value="Bombay High Court">Bombay High Court</option>
                <option value="High Court of Karnataka">High Court of Karnataka</option>
                <option value="District & Sessions Court">District & Sessions Court</option>
                <option value="National Company Law Tribunal (NCLT)">NCLT / Commercial Court</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Case Type / Classification
              </label>
              <select
                value={caseType}
                onChange={e => setCaseType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition bg-white"
              >
                <option value="Criminal Breach of Trust & Cheating">Criminal Breach of Trust & Cheating (Sec 405/420 IPC)</option>
                <option value="Anticipatory Bail & Criminal Protection">Anticipatory Bail Application (Sec 438 CrPC / 482 BNSS)</option>
                <option value="Commercial Contract Dispute & Damages">Commercial Contract Breach & Liquidated Damages</option>
                <option value="Dishonour of Cheque">Dishonour of Cheque (Sec 138 NI Act)</option>
                <option value="Quashing of FIR & Proceedings">Quashing Petition (Sec 482 CrPC / 528 BNSS)</option>
                <option value="Corporate Fraud & Forgery">Corporate Fraud & Forgery (Sec 468 IPC / 336 BNS)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Case / Reference Number (Optional)
              </label>
              <input
                type="text"
                value={caseNumber}
                onChange={e => setCaseNumber(e.target.value)}
                placeholder="e.g. CRL.M.C. 142/2024 or FIR No. 208/2023"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Case Narrative & Factual Allegations <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={5}
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Enter detailed facts, dates of transactions, alleged breach or statutory offences, amounts involved, and specific relief sought..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition leading-relaxed font-sans"
                required
              />
            </div>
          </div>
        </div>

        {/* Evidence & Documents Upload Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Documentary Evidence Ingestion
              </h2>
              <p className="text-xs text-slate-500">
                Attach contracts, FIR copies, legal notices, or bank ledger records (PDF, DOCX, TXT)
              </p>
            </div>
            <span className="text-xs text-slate-500 font-medium">{files.length} attached</span>
          </div>

          {/* Drag & Drop Area */}
          <label className="border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition bg-slate-50/50 hover:bg-slate-50 group">
            <div className="p-3 bg-white rounded-full border border-slate-200 shadow-xs mb-3 group-hover:scale-105 transition">
              <Upload className="w-6 h-6 text-indigo-600" />
            </div>
            <div className="text-sm font-semibold text-slate-800">
              Click to upload or drag and drop case files
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Supports PDF, DOCX, and TXT files • Multi-file analysis enabled
            </p>
            <input
              type="file"
              multiple
              accept=".pdf,.docx,.doc,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {/* Uploaded File List */}
          {files.length > 0 && (
            <div className="space-y-2 pt-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Uploaded Files Ready for Ingestion
              </div>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden bg-slate-50/30">
                {files.map((item, idx) => (
                  <div key={idx} className="p-3 flex items-center justify-between gap-3 text-sm">
                    <div className="flex items-center gap-3 truncate">
                      <div className="p-2 bg-indigo-50 text-indigo-600 rounded">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <div className="font-medium text-slate-800 truncate">{item.name}</div>
                        <div className="text-xs text-slate-400 flex items-center gap-2">
                          <span className="uppercase font-semibold text-slate-500">{item.type}</span>
                          <span>•</span>
                          <span>{formatFileSize(item.size)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        Ready
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-slate-400 hover:text-rose-600 transition p-1"
                        title="Remove file"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-sm font-semibold shadow-xs transition"
          >
            {isSubmitting ? (
              <>
                <FileCheck className="w-4 h-4 animate-spin text-white" />
                <span>Initializing Case Agents...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" />
                <span>Analyze Case</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
