import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, 
  Send, 
  X, 
  Scale, 
  BookOpen, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  Trash2 
} from 'lucide-react';
import { sendLegalChatMessage } from '../services/api';
import type { LegalChatSource, LegalChatResponse } from '../services/api';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  sources?: LegalChatSource[];
  usedCaseContext?: boolean;
  model?: string;
  elapsedSeconds?: number;
  timestamp: string;
}

interface LegalChatAssistantProps {
  activeCaseId?: string | null;
  activeCaseTitle?: string;
}

export const LegalChatAssistant: React.FC<LegalChatAssistantProps> = ({
  activeCaseId,
  activeCaseTitle
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [useCaseContext, setUseCaseContext] = useState<boolean>(Boolean(activeCaseId));
  const [inputQuery, setInputQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [expandedSources, setExpandedSources] = useState<Record<string, boolean>>({});
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: "Greetings Counsel. I am LEXORA, your local Indian legal research assistant powered by Indian Legal Llama 3.2 3B and statutory RAG.\n\nYou can query statutory provisions, section ingredients, or examine active case evidence and counterarguments.",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-switch mode when active case changes
  useEffect(() => {
    if (activeCaseId) {
      setUseCaseContext(true);
    } else {
      setUseCaseContext(false);
    }
  }, [activeCaseId]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [isOpen, messages]);

  const toggleSource = (sourceKey: string) => {
    setExpandedSources(prev => ({
      ...prev,
      [sourceKey]: !prev[sourceKey]
    }));
  };

  const handleSend = async (queryToSend?: string) => {
    const query = (queryToSend || inputQuery).trim();
    if (!query || loading) return;

    const userMsgId = String(Date.now());
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputQuery('');
    setLoading(true);

    try {
      // Build conversation history for API
      const history = messages
        .filter(m => m.id !== 'welcome')
        .slice(-4)
        .map(m => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text
        }));

      const res: LegalChatResponse = await sendLegalChatMessage({
        query,
        case_id: activeCaseId || null,
        use_case_context: useCaseContext && Boolean(activeCaseId),
        conversation_history: history
      });

      const assistantMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'assistant',
        text: res.answer,
        sources: res.sources,
        usedCaseContext: res.used_case_context,
        model: res.model,
        elapsedSeconds: res.elapsed_seconds,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, assistantMsg]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMsg: ChatMessage = {
        id: String(Date.now() + 1),
        sender: 'assistant',
        text: `Error connecting to local legal assistant: ${err.message || 'Unable to process query.'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: "Chat cleared. Ask any legal research query or analyze current case documents.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const samplePrompts = [
    {
      label: "Section 405 IPC Ingredients",
      prompt: "What are the essential ingredients required to prove Criminal Breach of Trust under Section 405 IPC / Section 316 BNS?"
    },
    {
      label: "Section 65B Evidence Act Certificate",
      prompt: "What are the mandatory conditions for a valid Section 65B Evidence Act / Section 63 BSA certificate for electronic records?"
    },
    {
      label: activeCaseId ? "Analyze Active Case Weaknesses" : "Civil vs Criminal Breach",
      prompt: activeCaseId 
        ? "Analyze the primary evidentiary weaknesses and counterarguments for this active case matter."
        : "What is the landmark test distinguishing a purely civil contractual dispute from criminal breach of trust?"
    }
  ];

  return (
    <>
      {/* Floating Action Button (bottom-right) */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-40 flex items-center gap-2.5 px-4 py-3 bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white rounded-full shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer border border-indigo-500/50 group"
          title="Ask LEXORA Legal Assistant"
        >
          <div className="relative">
            <Sparkles className="w-5 h-5 text-indigo-200 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-indigo-900"></span>
          </div>
          <div className="text-left pr-1">
            <div className="text-xs font-bold tracking-wide flex items-center gap-1">
              <span>Ask LEXORA</span>
            </div>
            <div className="text-[10px] text-indigo-200/80 font-medium">
              Legal AI Assistant
            </div>
          </div>
        </button>
      )}

      {/* Floating Chat Modal / Drawer */}
      {isOpen && (
        <div className="fixed bottom-5 right-5 z-50 w-[95vw] sm:w-[460px] h-[640px] max-h-[88vh] bg-white rounded-2xl shadow-2xl border border-slate-300 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white flex items-center justify-between border-b border-indigo-800/80">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-800/80 text-indigo-200 border border-indigo-600/40">
                <Scale className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-sm text-white tracking-tight">
                    LEXORA Legal Assistant
                  </h3>
                  <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                    Indian Legal Llama
                  </span>
                </div>
                <p className="text-[11px] text-indigo-200/80">
                  Statutory RAG Knowledge Base & Chambers AI
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={clearChat}
                title="Clear Chat History"
                className="p-1.5 text-indigo-300 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                title="Close Assistant"
                className="p-1.5 text-indigo-300 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Context Scope Selector */}
          <div className="bg-slate-100 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1 bg-white p-0.5 rounded-lg border border-slate-200 shadow-2xs">
              <button
                onClick={() => setUseCaseContext(false)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                  !useCaseContext
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                General Legal Query
              </button>
              <button
                onClick={() => {
                  if (activeCaseId) setUseCaseContext(true);
                }}
                disabled={!activeCaseId}
                title={!activeCaseId ? "Select an active case matter to enable case context" : "Include active case narrative & evidence"}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  useCaseContext && activeCaseId
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>Current Case Context</span>
              </button>
            </div>

            {useCaseContext && activeCaseTitle && (
              <span className="text-[10px] text-indigo-700 font-medium truncate max-w-[140px]" title={activeCaseTitle}>
                {activeCaseTitle}
              </span>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 text-xs">
            {messages.map((msg) => {
              const isUser = msg.sender === 'user';

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl p-3.5 shadow-2xs space-y-2 leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white rounded-br-xs'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                    }`}
                  >
                    {/* Header on assistant messages */}
                    {!isUser && (
                      <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5 text-[10px] text-slate-400">
                        <span className="font-bold text-indigo-600 flex items-center gap-1">
                          <Scale className="w-3 h-3" />
                          <span>LEXORA</span>
                        </span>
                        <span>{msg.timestamp}</span>
                      </div>
                    )}

                    {/* Message Body */}
                    <div className="whitespace-pre-wrap leading-relaxed text-xs">
                      {msg.text}
                    </div>

                    {/* Retrieved Statutory Sources Accordion */}
                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1">
                          <BookOpen className="w-3 h-3 text-indigo-600" />
                          <span>Retrieved Statutory Authorities ({msg.sources.length}):</span>
                        </div>

                        <div className="space-y-1.5">
                          {msg.sources.map((src, i) => {
                            const sourceKey = `${msg.id}_${i}`;
                            const isExpanded = expandedSources[sourceKey];

                            return (
                              <div
                                key={i}
                                className="rounded-lg border border-slate-200 bg-slate-50/70 p-2 text-[11px] space-y-1.5"
                              >
                                <div 
                                  onClick={() => toggleSource(sourceKey)}
                                  className="flex items-center justify-between cursor-pointer group"
                                >
                                  <div className="font-bold text-indigo-900 group-hover:text-indigo-700">
                                    {src.section} • <span className="font-normal text-slate-600">{src.statute}</span>
                                  </div>
                                  <div className="text-slate-400 group-hover:text-slate-600 flex items-center gap-0.5 text-[10px]">
                                    <span>{isExpanded ? 'Hide' : 'View'}</span>
                                    {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                  </div>
                                </div>

                                <div className="text-[10px] text-slate-600 font-medium">
                                  {src.title}
                                </div>

                                {isExpanded && (
                                  <div className="space-y-1 pt-1 border-t border-slate-200/80">
                                    <blockquote className="italic font-serif text-[10px] text-slate-700 bg-white p-2 rounded border border-slate-200/80">
                                      "{src.relevant_passage}"
                                    </blockquote>
                                    {src.citations && src.citations.length > 0 && (
                                      <div className="text-[10px] text-slate-500 pt-0.5">
                                        <span className="font-semibold text-slate-700">Precedents: </span>
                                        {src.citations.join('; ')}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Metadata footer */}
                    {!isUser && msg.elapsedSeconds && (
                      <div className="pt-1 text-[9px] text-slate-400 flex items-center justify-between">
                        <span>Generated in {msg.elapsedSeconds}s via local engine</span>
                        {msg.usedCaseContext && (
                          <span className="text-indigo-600 font-semibold">• Case context applied</span>
                        )}
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <span className="text-[10px] text-slate-400 mt-1 mr-1">
                      {msg.timestamp}
                    </span>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start gap-2 p-3.5 bg-white border border-slate-200 rounded-2xl rounded-bl-xs max-w-[85%] text-xs shadow-2xs space-y-1.5">
                <RefreshCw className="w-4 h-4 animate-spin text-indigo-600 flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-slate-700">
                    Querying Statutory RAG & Indian Legal Llama...
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Synthesizing grounded analysis without fabrication
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Suggestions */}
          {messages.length <= 2 && (
            <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap gap-1.5">
              {samplePrompts.map((p, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(p.prompt)}
                  disabled={loading}
                  className="text-[10px] font-medium px-2 py-1 bg-white hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 rounded-lg text-slate-600 transition truncate max-w-[200px] cursor-pointer disabled:opacity-50"
                  title={p.prompt}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {/* Input Box */}
          <div className="p-3 bg-white border-t border-slate-200 space-y-2">
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  useCaseContext && activeCaseId
                    ? `Ask about this matter (${activeCaseTitle?.slice(0, 20)}...)...`
                    : "Ask about Indian statutory law, section ingredients, or evidence requirements..."
                }
                rows={2}
                disabled={loading}
                className="flex-1 resize-none text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-slate-800 placeholder:text-slate-400"
              />

              <button
                onClick={() => handleSend()}
                disabled={!inputQuery.trim() || loading}
                className="p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition disabled:opacity-50 disabled:hover:bg-indigo-600 flex-shrink-0 cursor-pointer"
                title="Send query"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>

            {/* Disclaimer */}
            <div className="text-[10px] text-slate-400 text-center leading-tight">
              LEXORA is an autonomous legal assistant. Citations originate strictly from indexed Indian law. Not a replacement for counsel.
            </div>
          </div>
        </div>
      )}
    </>
  );
};
