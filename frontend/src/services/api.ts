export interface CaseItem {
  id: string;
  title: string;
  description: string;
  jurisdiction?: string;
  case_type?: string;
  case_number?: string;
  status: 'draft' | 'analyzing' | 'completed' | 'failed';
  created_at: string;
  updated_at?: string;
  document_count: number;
  has_report: boolean;
}

export interface CaseStats {
  total_cases: number;
  active_cases: number;
  total_documents: number;
  analyzed_cases: number;
}

export interface DocumentItem {
  id: string;
  filename: string;
  file_size: number;
  file_type: string;
  uploaded_at: string;
  entities?: {
    names?: string[];
    organizations?: string[];
    dates?: string[];
    amounts?: string[];
    key_clauses_or_allegations?: string[];
    events?: { date: string; event: string }[];
  };
}

export interface AgentTask {
  id: string;
  agent_name: string;
  status: 'pending' | 'running' | 'completed' | 'warning' | 'failed';
  output_data?: any;
  logs?: string;
  started_at?: string;
  completed_at?: string;
}

export interface CaseDetail {
  case: CaseItem;
  documents: DocumentItem[];
  tasks: AgentTask[];
  has_report: boolean;
}

export interface CaseStatusResponse {
  case_status: string;
  agents: Record<string, {
    status: 'pending' | 'running' | 'completed' | 'warning' | 'failed';
    output?: any;
    logs?: string;
    started_at?: string;
    completed_at?: string;
  }>;
  has_report: boolean;
}

export interface LegalSource {
  statute: string;
  section: string;
  title: string;
  relevant_passage: string;
  citations: string[];
  verified: boolean;
  relevance_score: number;
}

export interface TimelineEvent {
  date: string;
  event: string;
  source_document: string;
}

export interface EvidenceRef {
  document: string;
  detail: string;
}

export interface CounterargumentAnalysis {
  primary_argument: string;
  possible_counterargument: string;
  evidence_supporting_counterargument: string[];
  resolution_needed: string;
}

export interface StructuredArgument {
  claim_title: string;
  what_happened?: string;
  fact: string;
  legal_source: string;
  statute?: string;
  citations?: string[];
  why_relevant?: string;
  reasoning: string;
  potential_argument: string;
  perspective: string;
  supporting_evidence?: EvidenceRef[];
  contradicting_evidence?: EvidenceRef[];
  verification_status?: 'Verified' | 'Partially Supported' | 'Needs Review';
  counterargument?: CounterargumentAnalysis;
  uncertainty_level: string;
  uncertainty_note?: string;
}

export interface VerifierAudit {
  verification_state: 'Verified' | 'Partially Supported' | 'Needs Review';
  audit_checks: { check: string; finding: string; status: string }[];
  uncertainties: string[];
}

export interface EvidenceGapItem {
  id: string;
  title: string;
  why_matters: string;
  detected_by: string;
  related_issue?: string;
  resolved: boolean;
  resolved_by_doc?: string;
}

export function getGapTitle(gap: EvidenceGapItem | string): string {
  return typeof gap === 'string' ? gap : gap.title;
}

export function isGapResolved(gap: EvidenceGapItem | string): boolean {
  return typeof gap === 'object' && Boolean(gap.resolved);
}

export interface CaseReport {
  report_id: string;
  case_id: string;
  case_meta: {
    title: string;
    description: string;
    jurisdiction?: string;
    case_type?: string;
    case_number?: string;
  };
  summary: string;
  key_issues: string[];
  legal_sources: LegalSource[];
  timeline: TimelineEvent[];
  evidence_gaps: (EvidenceGapItem | string)[];
  arguments: StructuredArgument[];
  verification: VerifierAudit;
  uncertainties: string[];
  created_at: string;
}

export interface KnowledgeProvision {
  id: string;
  statute: string;
  section: string;
  title: string;
  content: string;
  citations: string[];
  keywords: string[];
}

export interface SystemHealthResponse {
  status: string;
  service: string;
  ollama: {
    status: 'healthy' | 'degraded' | 'down';
    ollama_connected: boolean;
    models_ready: boolean;
    configured_models: Record<string, { role: string; model: string; available: boolean }>;
    installed_models_count: number;
  };
}

export class ApiError extends Error {
  status?: number;
  statusText?: string;
  detail?: string;
  isNetworkError: boolean;

  constructor(message: string, options?: { status?: number; statusText?: string; detail?: string; isNetworkError?: boolean }) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status;
    this.statusText = options?.statusText;
    this.detail = options?.detail;
    this.isNetworkError = options?.isNetworkError || false;
  }
}

const API_BASE = '/api';

/**
 * Standardized API fetch wrapper with intelligent error extraction
 * and user-friendly fallback messages instead of generic "Failed to fetch".
 */
async function apiRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  let res: Response;

  try {
    res = await fetch(url, options);
  } catch (err: any) {
    // True network connection failure (e.g. backend offline or proxy refused)
    throw new ApiError(
      'LEXORA backend is unavailable. Make sure the local application is running.',
      { isNetworkError: true }
    );
  }

  if (!res.ok) {
    let errDetail: string | undefined;
    try {
      const data = await res.json();
      if (data && typeof data === 'object') {
        errDetail = data.detail || data.message || (typeof data === 'string' ? data : undefined);
      }
    } catch {
      // Body not JSON
    }

    if (res.status === 404) {
      throw new ApiError(
        errDetail || 'The requested resource was not found.',
        { status: res.status, statusText: res.statusText, detail: errDetail }
      );
    }

    if (res.status === 500) {
      throw new ApiError(
        errDetail || 'LEXORA encountered an internal error while processing the request.',
        { status: res.status, statusText: res.statusText, detail: errDetail }
      );
    }

    if (res.status === 502 || res.status === 503 || res.status === 504) {
      throw new ApiError(
        'LEXORA backend is unavailable or not responding.',
        { status: res.status, statusText: res.statusText, detail: errDetail, isNetworkError: true }
      );
    }

    throw new ApiError(
      errDetail || `Request failed with status ${res.status}: ${res.statusText}`,
      { status: res.status, statusText: res.statusText, detail: errDetail }
    );
  }

  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return res.json();
  }

  return {} as T;
}

export async function fetchDashboardStats(): Promise<CaseStats> {
  return apiRequest<CaseStats>('/cases/stats');
}

export async function fetchCases(): Promise<CaseItem[]> {
  return apiRequest<CaseItem[]>('/cases');
}

export async function createCase(data: {
  title: string;
  description: string;
  jurisdiction?: string;
  case_type?: string;
  case_number?: string;
}): Promise<CaseItem> {
  return apiRequest<CaseItem>('/cases', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

export async function fetchCaseDetail(caseId: string): Promise<CaseDetail> {
  return apiRequest<CaseDetail>(`/cases/${caseId}`);
}

export async function deleteCase(caseId: string): Promise<void> {
  return apiRequest<void>(`/cases/${caseId}`, { method: 'DELETE' });
}

export async function uploadDocument(caseId: string, file: File): Promise<any> {
  const formData = new FormData();
  formData.append('file', file);
  return apiRequest<any>(`/cases/${caseId}/documents`, {
    method: 'POST',
    body: formData,
  });
}

export async function deleteDocument(caseId: string, docId: string): Promise<void> {
  return apiRequest<void>(`/cases/${caseId}/documents/${docId}`, { method: 'DELETE' });
}

export async function triggerCaseAnalysis(caseId: string): Promise<void> {
  return apiRequest<void>(`/cases/${caseId}/analyze`, { method: 'POST' });
}

export async function fetchCaseStatus(caseId: string): Promise<CaseStatusResponse> {
  return apiRequest<CaseStatusResponse>(`/cases/${caseId}/status`);
}

export async function fetchCaseReport(caseId: string): Promise<CaseReport> {
  return apiRequest<CaseReport>(`/cases/${caseId}/report`);
}

export async function fetchKnowledgeProvisions(): Promise<KnowledgeProvision[]> {
  return apiRequest<KnowledgeProvision[]>('/knowledge/provisions');
}

export async function searchKnowledge(query: string): Promise<any> {
  return apiRequest<any>('/knowledge/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
}

export async function fetchSystemHealth(): Promise<SystemHealthResponse> {
  return apiRequest<SystemHealthResponse>('/system/health');
}

export interface LegalChatSource {
  statute: string;
  section: string;
  title: string;
  relevant_passage: string;
  citations: string[];
  relevance_score: number;
}

export interface LegalChatResponse {
  answer: string;
  sources: LegalChatSource[];
  used_case_context: boolean;
  case_title?: string;
  model: string;
  elapsed_seconds: number;
}

export interface LegalChatRequestPayload {
  query: string;
  case_id?: string | null;
  use_case_context: boolean;
  conversation_history?: { role: string; content: string }[];
}

export async function sendLegalChatMessage(payload: LegalChatRequestPayload): Promise<LegalChatResponse> {
  return apiRequest<LegalChatResponse>('/legal-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function reanalyzeCase(caseId: string): Promise<void> {
  return triggerCaseAnalysis(caseId);
}
