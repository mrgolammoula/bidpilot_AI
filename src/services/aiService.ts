import type {
  ClaimSupportStatus,
  EligibilityResult,
  Evidence,
  Opportunity,
  Organization,
  ProposalSection,
  Requirement,
  RequirementCategory,
  RequirementPriority,
  EvaluationCriterion,
} from '../types/domain';

export interface AiStatusResponse {
  configured: boolean;
  model: string | null;
}

export interface DocumentAnalysisResult {
  opportunity: {
    title: string;
    issuer: string;
    type: string;
    description: string;
    deadline: string | null;
    deadlineTimezone: string | null;
    fundingAmount: number | null;
    currency: string | null;
  };
  requirements: Array<{
    tempId: string;
    description: string;
    category: RequirementCategory;
    priority: RequirementPriority;
    mandatory: boolean;
    sourceExcerpt: string;
    sourceLocation: string | null;
    confidence: number;
    ambiguous?: boolean;
  }>;
  evaluationCriteria: Array<{
    tempId: string;
    description: string;
    officialWeight: number | null;
    sourceExcerpt: string;
  }>;
  ambiguities: string[];
  missingInformation: string[];
}

export interface EligibilityAssessmentResult {
  assessments: Array<{
    requirementId: string;
    result: EligibilityResult;
    explanation: string;
    evidenceIds: string[];
    missingInformation: string[];
    recommendedAction: string;
  }>;
}

export interface EvidenceMatchResult {
  matches: Array<{
    requirementId: string;
    evidenceIds: string[];
    matchExplanation: string;
    limitations: string[];
    confidence: number;
  }>;
}

export interface ProposalGenerationResult {
  sectionName: string;
  content: string;
  claims: Array<{
    text: string;
    evidenceIds: string[];
    supportStatus: ClaimSupportStatus;
  }>;
  missingInformation: string[];
  requirementsAddressed: string[];
}

export interface EvaluationLabResult {
  criteria: Array<{
    criterionId: string;
    assessment: string;
    strengths: string[];
    gaps: string[];
    recommendations: string[];
    missingInformation: string[];
  }>;
  overallSummary: string;
  blockers: string[];
  limitations: string[];
}

export interface AmendmentAnalysisResult {
  summary: string;
  newRequirements: Array<{
    description: string;
    category: RequirementCategory;
    priority: RequirementPriority;
    sourceExcerpt: string;
  }>;
  modifiedRequirements: Array<{
    existingRequirementId: string;
    changeSummary: string;
    sourceExcerpt: string;
  }>;
  deadlineChange: string | null;
  reviewWarnings: string[];
}

async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  let body: Record<string, unknown> = {};
  try {
    body = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new Error(`Server returned an unexpected response (${response.status}).`);
  }
  if (!response.ok) {
    throw new Error(typeof body.error === 'string' ? body.error : `AI request failed (${response.status}).`);
  }
  return body as T;
}

export async function getAiStatus(): Promise<AiStatusResponse> {
  try {
    const res = await fetch('/api/ai/status');
    if (!res.ok) return { configured: false, model: null };
    return (await res.json()) as AiStatusResponse;
  } catch {
    return { configured: false, model: null };
  }
}

export async function analyzeDocumentWithAi(documentName: string, documentText: string): Promise<DocumentAnalysisResult> {
  return postJson<DocumentAnalysisResult>('/api/ai/analyze-document', { documentName, documentText });
}

export async function assessEligibilityWithAi(
  organization: Organization,
  requirements: Requirement[],
  approvedEvidence: Evidence[],
): Promise<EligibilityAssessmentResult> {
  return postJson<EligibilityAssessmentResult>('/api/ai/assess-eligibility', {
    organization: {
      name: organization.name,
      type: organization.type,
      location: organization.location,
      description: organization.description,
      profile: organization.profile,
    },
    requirements: requirements.map((r) => ({
      id: r.id,
      description: r.description,
      category: r.category,
      priority: r.priority,
      sourceExcerpt: r.sourceExcerpt,
    })),
    approvedEvidence: approvedEvidence.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      description: e.description,
      source: e.source,
      verifiedAt: e.verifiedAt,
      expiryDate: e.expiryDate,
    })),
  });
}

export async function matchEvidenceWithAi(
  requirements: Requirement[],
  approvedEvidence: Evidence[],
): Promise<EvidenceMatchResult> {
  return postJson<EvidenceMatchResult>('/api/ai/match-evidence', {
    requirements: requirements.map((r) => ({
      id: r.id,
      description: r.description,
      category: r.category,
      priority: r.priority,
    })),
    approvedEvidence: approvedEvidence.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      description: e.description,
      source: e.source,
      expiryDate: e.expiryDate,
    })),
  });
}

export async function generateProposalSectionWithAi(params: {
  opportunity: Opportunity;
  organization: Organization;
  sectionName: string;
  requirements: Requirement[];
  approvedEvidence: Evidence[];
  instructions: string;
}): Promise<ProposalGenerationResult> {
  return postJson<ProposalGenerationResult>('/api/ai/generate-proposal', {
    opportunity: {
      title: params.opportunity.title,
      issuer: params.opportunity.issuer,
      type: params.opportunity.type,
      description: params.opportunity.description,
      deadline: params.opportunity.deadline,
      deadlineTimezone: params.opportunity.deadlineTimezone,
      fundingAmount: params.opportunity.fundingAmount,
      currency: params.opportunity.currency,
    },
    organization: {
      name: params.organization.name,
      type: params.organization.type,
      location: params.organization.location,
      description: params.organization.description,
      profile: params.organization.profile,
    },
    sectionName: params.sectionName,
    requirements: params.requirements.map((r) => ({
      id: r.id,
      description: r.description,
      category: r.category,
      priority: r.priority,
      sourceExcerpt: r.sourceExcerpt,
    })),
    approvedEvidence: params.approvedEvidence.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      description: e.description,
      source: e.source,
      expiryDate: e.expiryDate,
    })),
    instructions: params.instructions,
  });
}

export async function evaluateProposalWithAi(params: {
  opportunity: Opportunity;
  criteria: EvaluationCriterion[];
  requirements: Requirement[];
  sections: ProposalSection[];
}): Promise<EvaluationLabResult> {
  return postJson<EvaluationLabResult>('/api/ai/evaluate-proposal', {
    opportunity: {
      title: params.opportunity.title,
      issuer: params.opportunity.issuer,
      type: params.opportunity.type,
      description: params.opportunity.description,
    },
    criteria: params.criteria.map((c) => ({
      id: c.id,
      description: c.description,
      officialWeight: c.officialWeight,
      sourceExcerpt: c.sourceExcerpt,
    })),
    requirements: params.requirements.map((r) => ({
      id: r.id,
      description: r.description,
      category: r.category,
      mandatory: r.mandatory,
    })),
    sections: params.sections.map((s) => ({
      name: s.name,
      content: s.content,
      evidenceIds: s.evidenceIds,
      requirementIds: s.requirementIds,
      reviewStatus: s.reviewStatus,
    })),
  });
}

export async function analyzeAmendmentWithAi(
  amendmentText: string,
  existingRequirements: Requirement[],
): Promise<AmendmentAnalysisResult> {
  return postJson<AmendmentAnalysisResult>('/api/ai/analyze-amendment', {
    amendmentText,
    existingRequirements: existingRequirements.map((r) => ({
      id: r.id,
      description: r.description,
      category: r.category,
      priority: r.priority,
    })),
  });
}
