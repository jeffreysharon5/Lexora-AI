import React from 'react';
import { X, FileText, Tag, Building2, User } from 'lucide-react';
import type { DocumentItem } from '../services/api';

interface DocumentModalProps {
  docName: string;
  documents: DocumentItem[];
  onClose: () => void;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({
  docName,
  documents,
  onClose,
}) => {
  const doc = documents.find(
    (d) => d.filename.toLowerCase() === docName.toLowerCase() || docName.includes(d.filename)
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-2.5 truncate">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div className="truncate">
              <h3 className="font-bold text-sm text-slate-900 truncate">
                {docName}
              </h3>
              <p className="text-[11px] text-slate-400">
                Evidentiary Case Record
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 text-xs">
          {doc ? (
            <>
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80">
                <div>
                  <span className="text-slate-400 uppercase tracking-wider text-[10px] block">File Size</span>
                  <span className="font-semibold text-slate-800">
                    {(doc.file_size / 1024).toFixed(1)} KB
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase tracking-wider text-[10px] block">Format</span>
                  <span className="font-semibold uppercase text-slate-800">
                    {doc.file_type || 'TXT / DOC'}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400 uppercase tracking-wider text-[10px] block">Uploaded At</span>
                  <span className="font-medium text-slate-700">
                    {new Date(doc.uploaded_at).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Extracted Entities */}
              {doc.entities && (
                <div className="space-y-3 pt-2">
                  <span className="font-bold text-slate-900 uppercase tracking-wider text-[11px] block">
                    Extracted Legal Entities & Assertions
                  </span>

                  {doc.entities.names && doc.entities.names.length > 0 && (
                    <div className="flex items-start gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-500 font-medium">Parties: </span>
                        <span className="text-slate-800">{doc.entities.names.join(', ')}</span>
                      </div>
                    </div>
                  )}

                  {doc.entities.organizations && doc.entities.organizations.length > 0 && (
                    <div className="flex items-start gap-2">
                      <Building2 className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-500 font-medium">Entities: </span>
                        <span className="text-slate-800">{doc.entities.organizations.join(', ')}</span>
                      </div>
                    </div>
                  )}

                  {doc.entities.amounts && doc.entities.amounts.length > 0 && (
                    <div className="flex items-start gap-2">
                      <Tag className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <span className="text-slate-500 font-medium">Consideration Amounts: </span>
                        <span className="text-slate-800 font-mono">{doc.entities.amounts.join(', ')}</span>
                      </div>
                    </div>
                  )}

                  {doc.entities.key_clauses_or_allegations && doc.entities.key_clauses_or_allegations.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-slate-500 font-medium block">Key Covenants / Clauses:</span>
                      <div className="space-y-1">
                        {doc.entities.key_clauses_or_allegations.slice(0, 3).map((cl, i) => (
                          <div key={i} className="p-2 bg-slate-50 rounded border border-slate-200 text-slate-700 italic">
                            "{cl}"
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="p-6 text-center text-slate-500 space-y-2">
              <p>Evidentiary statement referenced from primary intake record.</p>
              <p className="text-[11px] text-slate-400">
                Detailed file metadata will populate upon uploading additional formal documentary exhibits.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
