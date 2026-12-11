import React, { useState, useEffect } from 'react';
import { 
  Search, 
  RefreshCw,
  FileCheck
} from 'lucide-react';
import { fetchKnowledgeProvisions, searchKnowledge } from '../services/api';
import type { KnowledgeProvision, LegalSource } from '../services/api';

export const KnowledgeBaseView: React.FC = () => {
  const [provisions, setProvisions] = useState<KnowledgeProvision[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<LegalSource[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProvisions();
  }, []);

  const loadProvisions = async () => {
    try {
      const data = await fetchKnowledgeProvisions();
      setProvisions(data);
    } catch (err) {
      console.error("Failed to load provisions:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }

    setSearching(true);
    try {
      const data = await searchKnowledge(searchQuery);
      setSearchResults(data.results || []);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Statutory Legal Knowledge Base
        </h1>
        <p className="text-slate-600 text-sm mt-1">
          Local indexed statutory corpus powering LEXORA's Retrieval-Augmented Generation (RAG) engine.
        </p>
      </div>

      {/* RAG Search Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
        <form onSubmit={handleSearch} className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            Search Indexed Statutes, Sections & Precedents
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="e.g. Section 420 IPC, anticipatory bail, electronic records 65B, breach of contract..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold shadow-xs transition flex items-center gap-2"
            >
              {searching ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>Query RAG</span>
            </button>
            {searchResults !== null && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchResults(null);
                }}
                className="px-4 py-2.5 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-lg text-sm font-semibold transition"
              >
                Clear
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Search Results if any */}
      {searchResults !== null && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Query Results for "{searchQuery}"</span>
            <span>{searchResults.length} source(s) found</span>
          </div>

          {searchResults.length === 0 ? (
            <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-slate-500 text-sm">
              <FileCheck className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold text-slate-700">No verified source found.</p>
              <p className="text-xs text-slate-400 mt-1">
                LEXORA does not invent citations. When reliable statutory records are unavailable, it reports zero match.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {searchResults.map((item, idx) => (
                <div key={idx} className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-indigo-900">{item.section}</span>
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      Relevance Score: {item.relevance_score}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-slate-800">{item.title}</h3>
                  <p className="text-xs text-slate-600 font-serif leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200/60">
                    "{item.relevant_passage}"
                  </p>
                  {item.citations && item.citations.length > 0 && (
                    <div className="text-[11px] text-slate-500">
                      <strong>Citations:</strong> {item.citations.join('; ')}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Full Indexed Corpus */}
      {searchResults === null && (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Indexed Seed Corpus ({provisions.length} provisions)</span>
            <span>100% Local Vector RAG</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400">
              <RefreshCw className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
              <p className="text-xs">Loading statutory provisions...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {provisions.map((prov) => (
                <div key={prov.id} className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-indigo-900 bg-indigo-50 px-2.5 py-0.5 rounded border border-indigo-200">
                      {prov.section}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {prov.statute}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">
                    {prov.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed font-serif bg-slate-50/70 p-3 rounded-lg border border-slate-200/50">
                    {prov.content}
                  </p>

                  <div className="flex flex-wrap items-center justify-between pt-1 gap-2 text-xs">
                    <div className="text-[11px] text-slate-500">
                      <strong className="text-slate-700">Landmark Precedents: </strong>
                      <span>{prov.citations.join('; ') || 'Statutory Code'}</span>
                    </div>

                    <div className="flex gap-1 flex-wrap">
                      {prov.keywords.slice(0, 4).map((kw, i) => (
                        <span key={i} className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-mono">
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
