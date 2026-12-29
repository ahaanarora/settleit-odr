const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api/v1';

export class ApiError extends Error {
  status: number;
  data: any;
  constructor(status: number, message: string, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('settleit_token');
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    localStorage.setItem('settleit_token', token);
  } else {
    localStorage.removeItem('settleit_token');
  }
}

async function apiFetch<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = `${API_BASE}${endpoint}`;
  try {
    const res = await fetch(url, { ...options, headers });
    if (!res.ok) {
      let errBody;
      try {
        errBody = await res.json();
      } catch {
        errBody = { detail: res.statusText };
      }
      throw new ApiError(res.status, errBody.detail || 'API request failed', errBody);
    }
    return (await res.json()) as T;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(500, err.message || 'Network connection failed');
  }
}

export const api = {
  // Auth
  login: (email: string, password: string = 'Password123!') =>
    apiFetch<any>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  
  register: (payload: any) =>
    apiFetch<any>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => apiFetch<any>('/auth/me'),

  // Cases
  getCases: (params?: { status?: string; category?: string; tier?: string; search?: string }) => {
    const q = new URLSearchParams();
    if (params?.status && params.status !== 'all') q.set('status', params.status);
    if (params?.category && params.category !== 'all') q.set('category', params.category);
    if (params?.tier && params.tier !== 'all') q.set('tier', params.tier);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return apiFetch<any[]>(`/cases${qs}`);
  },

  getCaseDetail: (caseId: string) => apiFetch<any>(`/cases/${caseId}`),

  createCase: (payload: any) =>
    apiFetch<any>('/cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  createGuidedCase: (payload: any) =>
    apiFetch<any>('/cases/guided', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCaseFacts: (caseId: string, agreed_facts: string[], disputed_facts: string[]) =>
    apiFetch<any>(`/cases/${caseId}/facts`, {
      method: 'PATCH',
      body: JSON.stringify({ agreed_facts, disputed_facts }),
    }),

  updateCasePilot: (caseId: string, is_pilot: boolean) =>
    apiFetch<any>(`/cases/${caseId}/pilot`, {
      method: 'PATCH',
      body: JSON.stringify({ is_pilot }),
    }),

  getCaseTimeline: (caseId: string) =>
    apiFetch<any[]>(`/cases/${caseId}/timeline`),

  updateTier: (caseId: string, target_tier: string, reason: string) =>
    apiFetch<any>(`/cases/${caseId}/tier`, {
      method: 'PATCH',
      body: JSON.stringify({ target_tier, reason }),
    }),

  // AI & NLP
  liveAnalyze: (narrative_text: string) =>
    apiFetch<any>('/ai/analyze', {
      method: 'POST',
      body: JSON.stringify({ narrative_text }),
    }),

  explainProposal: (proposalId: string) => apiFetch<any>(`/ai/explain/${proposalId}`),

  // Evidence
  uploadEvidence: (caseId: string, file: File, category: string = 'receipt') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);
    return apiFetch<any>(`/cases/${caseId}/evidence/upload`, {
      method: 'POST',
      body: formData,
    });
  },

  getEvidence: (caseId: string) => apiFetch<any[]>(`/cases/${caseId}/evidence`),

  getCaseDossierFiles: (caseId: string) =>
    apiFetch<any>(`/cases/${caseId}/dossier/files`),

  analyzeCaseDossier: (caseId: string) =>
    apiFetch<any>(`/cases/${caseId}/dossier/analyze`, {
      method: 'POST',
    }),

  getBackendBaseUrl: () => API_BASE,

  // Negotiation & Offers
  getMessages: (caseId: string) => apiFetch<any[]>(`/cases/${caseId}/messages`),

  sendMessage: (caseId: string, content: string, proposal_ref_id?: string) =>
    apiFetch<any>(`/cases/${caseId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, proposal_ref_id }),
    }),

  getOffers: (caseId: string) => apiFetch<any[]>(`/cases/${caseId}/offers`),

  createOffer: (caseId: string, payload: {
    offer_type: string;
    amount: number;
    terms: string;
    currency?: string;
    expires_in_days?: number;
    instalments?: any[];
  }) =>
    apiFetch<any>(`/cases/${caseId}/offers`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  acceptOffer: (caseId: string, offerId: string) =>
    apiFetch<any>(`/cases/${caseId}/offers/${offerId}/accept`, {
      method: 'POST',
    }),

  withdrawOffer: (caseId: string, offerId: string) =>
    apiFetch<any>(`/cases/${caseId}/offers/${offerId}/withdraw`, {
      method: 'POST',
    }),

  getReferenceRange: (caseId: string) =>
    apiFetch<any>(`/cases/${caseId}/reference-range`),

  // Settlement Agreements & E-Signatures
  getAgreement: (caseId: string) =>
    apiFetch<any>(`/cases/${caseId}/agreement`),

  signAgreement: (caseId: string, otp: string, party_role: string) =>
    apiFetch<any>(`/cases/${caseId}/agreement/sign`, {
      method: 'POST',
      body: JSON.stringify({ otp, party_role }),
    }),

  // Obligations
  getObligations: (caseId: string) =>
    apiFetch<any[]>(`/cases/${caseId}/obligations`),

  markObligationDone: (caseId: string, oblId: string, proof_reference: string, note?: string) =>
    apiFetch<any>(`/cases/${caseId}/obligations/${oblId}/mark-done`, {
      method: 'POST',
      body: JSON.stringify({ proof_reference, note }),
    }),

  confirmObligation: (caseId: string, oblId: string, confirmed: boolean, dispute_reason?: string) =>
    apiFetch<any>(`/cases/${caseId}/obligations/${oblId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ confirmed, dispute_reason }),
    }),

  escalateObligation: (caseId: string, oblId: string) =>
    apiFetch<any>(`/cases/${caseId}/obligations/${oblId}/escalate`, {
      method: 'POST',
    }),

  // Mediator Desk
  getMediatorQueue: () => apiFetch<any[]>('/mediator/queue'),

  assignMediator: (caseId: string, mediator_id: string) =>
    apiFetch<any>(`/mediator/cases/${caseId}/assign`, {
      method: 'POST',
      body: JSON.stringify({ mediator_id }),
    }),

  scheduleMediationSession: (caseId: string, payload: {
    session_at: string;
    meeting_link: string;
    session_link?: string;
    instructions?: string;
  }) =>
    apiFetch<any>(`/mediator/cases/${caseId}/session`, {
      method: 'POST',
      body: JSON.stringify({
        session_at: payload.session_at,
        meeting_link: payload.meeting_link,
        session_link: payload.session_link || payload.meeting_link,
        instructions: payload.instructions,
      }),
    }),

  getPrivateNotes: (caseId: string) =>
    apiFetch<any>(`/mediator/cases/${caseId}/private-notes`),

  updatePrivateNotes: (caseId: string, private_notes: string) =>
    apiFetch<any>(`/mediator/cases/${caseId}/private-notes`, {
      method: 'PATCH',
      body: JSON.stringify({ private_notes, notes: private_notes }),
    }),

  submitMediatorProposal: (caseId: string, payload: {
    offer_type: string;
    amount: number;
    terms: string;
    currency?: string;
    expires_in_days?: number;
    instalments?: any[];
  }) =>
    apiFetch<any>(`/mediator/cases/${caseId}/proposal`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitMediatorOverride: (payload: {
    case_id: string;
    original_proposal_id?: string;
    proposal_type?: string;
    title: string;
    amount: number;
    currency?: string;
    terms: string;
    fairness_score: number;
    justification: string;
  }) =>
    apiFetch<any>('/mediator/override', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Audit Ledger
  getAuditTrail: (caseId: string) => apiFetch<any[]>(`/cases/${caseId}/audit`),

  verifyAuditTrail: (caseId: string) =>
    apiFetch<any>(`/cases/${caseId}/audit/verify`, {
      method: 'POST',
    }),

  // Analytics
  getAnalyticsSummary: (is_pilot?: boolean) => {
    const q = is_pilot !== undefined ? `?is_pilot=${is_pilot}` : '';
    return apiFetch<any>(`/analytics/summary${q}`);
  },

  // Public Certificate Verification
  verifyCertificate: (queryId: string) =>
    apiFetch<any>(`/verify/${encodeURIComponent(queryId)}`),

  // Privacy & Consent
  exportData: () => apiFetch<any>('/privacy/export'),

  updateConsent: (consent_data_processing: boolean, consent_ai_assistance: boolean) =>
    apiFetch<any>('/privacy/consent', {
      method: 'PATCH',
      body: JSON.stringify({ consent_data_processing, consent_ai_assistance }),
    }),

  deleteAccount: () =>
    apiFetch<any>('/privacy/me', {
      method: 'DELETE',
    }),

  // Dev Outbox
  getOutboxMessages: (params?: { case_id?: string; recipient?: string }) => {
    const q = new URLSearchParams();
    if (params?.case_id) q.set('case_id', params.case_id);
    if (params?.recipient) q.set('recipient', params.recipient);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return apiFetch<any[]>(`/outbox${qs}`);
  },

  clearOutbox: () =>
    apiFetch<any>('/outbox/clear', {
      method: 'DELETE',
    }),

  // Respondent Portal
  getInviteDetails: (token: string) =>
    apiFetch<any>(`/respondent/invite/${token}`),

  verifyInviteOtp: (token: string, otp: string) =>
    apiFetch<any>(`/respondent/invite/${token}/verify`, {
      method: 'POST',
      body: JSON.stringify({ otp }),
    }),

  submitRespondentAction: (token: string, payload: any) =>
    apiFetch<any>(`/respondent/invite/${token}/respond`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  checkCaseDeadline: (caseId: string) =>
    apiFetch<any>(`/respondent/check-deadline/${caseId}`, {
      method: 'POST',
    }),

  // Legal Knowledge Base (RAG)
  searchLegalProvisions: (query: string, disputeType?: string, caseId?: string, topK: number = 5) =>
    apiFetch<any[]>('/legal/search', {
      method: 'POST',
      body: JSON.stringify({ query, dispute_type: disputeType, case_id: caseId, top_k: topK }),
    }),

  listLegalProvisions: (params?: { act?: string; verification_status?: string; q?: string }) => {
    const q = new URLSearchParams();
    if (params?.act) q.set('act', params.act);
    if (params?.verification_status) q.set('verification_status', params.verification_status);
    if (params?.q) q.set('q', params.q);
    const qs = q.toString() ? `?${q.toString()}` : '';
    return apiFetch<any[]>(`/legal/provisions${qs}`);
  },

  createLegalProvision: (payload: any) =>
    apiFetch<any>('/legal/provisions', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyLegalProvision: (provisionId: string, verifiedBy: string, notes?: string) =>
    apiFetch<any>(`/legal/provisions/${provisionId}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ verified_by: verifiedBy, notes }),
    }),

  getProvisionHistory: (provisionId: string) =>
    apiFetch<any>(`/legal/provisions/${provisionId}/history`),

  reportIncorrectCitation: (payload: { provision_id: string; reason: string; case_id?: string; reported_by?: string }) =>
    apiFetch<any>('/legal/report-citation', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getDisputePlaybook: (disputeType: string) =>
    apiFetch<any>(`/legal/playbooks/${disputeType}`),

  // Public Legal Docket Ingestion & Analyzer
  getDocketPresets: () => apiFetch<any[]>('/dockets/presets'),

  analyzeDocket: (payload: { raw_text?: string; preset_id?: string }) =>
    apiFetch<any>('/dockets/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadDocketFile: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiFetch<any>('/dockets/upload', {
      method: 'POST',
      body: formData,
    });
  },

  instantiateDocket: (payload: { preset_id?: string; custom_analysis?: any; is_pilot?: boolean }) =>
    apiFetch<any>('/dockets/instantiate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
