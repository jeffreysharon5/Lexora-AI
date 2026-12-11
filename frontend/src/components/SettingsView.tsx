import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  RefreshCw, 
  Lock
} from 'lucide-react';
import { fetchSystemHealth } from '../services/api';

export const SettingsView: React.FC = () => {
  const [health, setHealth] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHealth();
  }, []);

  const loadHealth = async () => {
    setLoading(true);
    try {
      const data = await fetchSystemHealth();
      setHealth(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          System Configuration & Local Engine
        </h1>
        <p className="text-slate-600 text-sm mt-1">
          Technical specifications of LEXORA's local inference runtime and multi-agent routing.
        </p>
      </div>

      {/* Model Routing Architecture Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">
              Active Local Model Routing
            </h2>
          </div>
          <button
            onClick={loadHealth}
            disabled={loading}
            className="text-xs px-3 py-1 rounded-md border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center gap-1.5 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Status</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900">Primary Legal-Domain Model</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded border border-emerald-200">Active</span>
            </div>
            <div className="text-xs font-mono text-slate-700 font-medium">
              Indian-Legal-Llama-3.2-3B-GGUF
            </div>
            <p className="text-[11px] text-slate-500">
              Handles statutory comprehension, Indian criminal & civil law provisions, and argument structure.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900">Fast Document Extraction</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded border border-emerald-200">Active</span>
            </div>
            <div className="text-xs font-mono text-slate-700 font-medium">
              qwen3:1.7b
            </div>
            <p className="text-[11px] text-slate-500">
              Ultra-low latency extraction of named entities, dates, clauses, and transaction amounts from PDFs.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900">Strong Legal Reasoning</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded border border-emerald-200">Active</span>
            </div>
            <div className="text-xs font-mono text-slate-700 font-medium">
              qwen2.5:7b
            </div>
            <p className="text-[11px] text-slate-500">
              Complex contradiction analysis, timeline reconciliation, and fact-to-law deductive synthesis.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-900">Deep Reasoning & Critic</span>
              <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded border border-emerald-200">Active</span>
            </div>
            <div className="text-xs font-mono text-slate-700 font-medium">
              deepseek-r1:8b
            </div>
            <p className="text-[11px] text-slate-500">
              Rigorous evidentiary verifier, statutory citation verification, and uncertainty flagger.
            </p>
          </div>
        </div>
      </div>

      {/* Runtime & Privacy Status Card */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
          Local Security & Environment
        </h2>

        <div className="space-y-3 text-xs text-slate-600">
          <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">Inference Endpoint</span>
            <span className="font-mono text-slate-800">
              http://127.0.0.1:11434 ({health?.ollama?.installed_models_count || 14} models installed)
            </span>
          </div>

          <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">Backend API</span>
            <span className="font-mono text-slate-800">FastAPI ASGI on port 8000</span>
          </div>

          <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
            <span className="text-slate-500">Case Registry & Data Store</span>
            <span className="font-mono text-slate-800">SQLite (d:\projects2\lexora\backend\data\lexora.db)</span>
          </div>

          <div className="flex items-center justify-between py-1.5">
            <span className="text-slate-500">Data Privacy Assurance</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              <Lock className="w-3 h-3" />
              100% Offline / Air-Gapped Capable
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
