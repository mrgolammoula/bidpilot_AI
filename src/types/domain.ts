export type OpportunityStatus =
  | 'DRAFT'
  | 'ANALYZING'
  | 'IN_PROGRESS'
  | 'UNDER_REVIEW'
  | 'READY_FOR_APPROVAL'
  | 'SUBMITTED_EXTERNALLY'
  | 'ARCHIVED';

export type OpportunityType = 'Grant' | 'Procurement RFP' | 'Tender' | 'Funding Call' | 'Other';

export type ProcessingStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'NEEDS_MANUAL_REVIEW';

export type RequirementCategory =
  | 'ELIGIBILITY'
  | 'TECHNICAL'
  | 'FINANCIAL'
  | 'DOCUMENT'
  | 'DELIVERABLE'
  | 'EVALUATION'
  | 'SUBMISSION'
  | 'OTHER';

export type RequirementPriority = 'MANDATORY' | 'OPTIONAL' | 'SCORED' | 'INFORMATIONAL';

export type RequirementReviewStatus =
  | 'PENDING_REVIEW'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'NEEDS_CLARIFICATION';

export type EvidenceCategory =
  | 'ORGANIZATION_PROFILE'
  | 'PREVIOUS_PROJECT'
  | 'EXPERIENCE'
  | 'STAFF_QUALIFICATION'
  | 'CERTIFICATION'
  | 'PARTNERSHIP'
  | 'FINANCIAL_INFORMATION'
  | 'POLICY'
  | 'ORGANIZATIONAL_CAPACITY'
  | 'OTHER';

export type EvidenceVerificationStatus = 'DRAFT' | 'APPROVED' | 'REJECTED' | 'EXPIRED';

export type EligibilityResult = 'PASS' | 'FAIL' | 'NEEDS_VERIFICATION';

export type ComplianceStatus =
  | 'NOT_REVIEWED'
  | 'NEEDS_VERIFICATION'
  | 'COMPLIANT'
  | 'PARTIALLY_COMPLIANT'
  | 'NON_COMPLIANT'
  | 'NOT_APPLICABLE';

export type ProposalStatus = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';

export type SectionReviewStatus = 'DRAFT' | 'NEEDS_REVIEW' | 'APPROVED' | 'REJECTED';

export type TaskStatus = 'TO_DO' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'COMPLETED';

export type ClaimSupportStatus = 'SUPPORTED' | 'UNSUPPORTED' | 'NEEDS_VERIFICATION';

export type DemoRole = 'Demo User' | 'Demo Admin';

export interface OrganizationProfile {
  mission: string;
  areasOfOperation: string;
  organizationalExperience: string;
  staffInformation: string;
  certifications: string;
  partnerships: string;
  financialCapacity: string;
  previousProjects: string;
}

export interface Organization {
  id: string;
  name: string;
  type: string;
  location: string;
  description: string;
  profile: OrganizationProfile;
  createdAt: string;
  updatedAt: string;
}

export interface Opportunity {
  id: string;
  organizationId: string;
  title: string;
  type: OpportunityType;
  issuer: string;
  description: string;
  deadline: string | null;
  deadlineTimezone: string | null;
  fundingAmount: number | null;
  currency: string | null;
  status: OpportunityStatus;
  createdAt: string;
  updatedAt: string;
}

export interface SourceDocument {
  id: string;
  opportunityId: string;
  name: string;
  type: string;
  extractedText: string;
  version: number;
  uploadedAt: string;
  processingStatus: ProcessingStatus;
  sourceNotes: string;
}

export interface Requirement {
  id: string;
  opportunityId: string;
  sourceDocumentId: string | null;
  description: string;
  category: RequirementCategory;
  priority: RequirementPriority;
  mandatory: boolean;
  requiresEvidence: boolean;
  sourceExcerpt: string;
  sourceLocation: string | null;
  confidence: number | null;
  reviewStatus: RequirementReviewStatus;
  createdAt: string;
  updatedAt: string;
}

export interface EvaluationCriterion {
  id: string;
  opportunityId: string;
  sourceDocumentId: string | null;
  description: string;
  officialWeight: number | null;
  sourceExcerpt: string;
  createdAt: string;
}

export interface Evidence {
  id: string;
  organizationId: string;
  title: string;
  category: EvidenceCategory;
  description: string;
  source: string;
  sourceDocumentId: string | null;
  verificationStatus: EvidenceVerificationStatus;
  owner: string;
  createdAt: string;
  verifiedAt: string | null;
  expiryDate: string | null;
}

export interface EligibilityAssessment {
  id: string;
  opportunityId: string;
  requirementId: string;
  result: EligibilityResult;
  explanation: string;
  evidenceIds: string[];
  missingInformation: string[];
  recommendedAction: string;
  reviewer: string;
  reviewedAt: string;
  updatedAt: string;
}

export interface ComplianceRecord {
  id: string;
  opportunityId: string;
  requirementId: string;
  status: ComplianceStatus;
  evidenceIds: string[];
  assignedOwner: string;
  notes: string;
  updatedAt: string;
}

export interface Proposal {
  id: string;
  opportunityId: string;
  title: string;
  status: ProposalStatus;
  currentVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface SectionClaim {
  text: string;
  evidenceIds: string[];
  supportStatus: ClaimSupportStatus;
}

export interface ProposalSection {
  id: string;
  proposalId: string;
  name: string;
  content: string;
  evidenceIds: string[];
  requirementIds: string[];
  claims: SectionClaim[];
  missingInformation: string[];
  reviewStatus: SectionReviewStatus;
  updatedAt: string;
}

export interface ProposalVersionSnapshotSection {
  name: string;
  content: string;
  evidenceIds: string[];
  requirementIds: string[];
  reviewStatus: SectionReviewStatus;
}

export interface ProposalVersion {
  id: string;
  proposalId: string;
  versionNumber: number;
  sectionsSnapshot: ProposalVersionSnapshotSection[];
  createdAt: string;
  createdBy: string;
  changeDescription: string;
}

export interface Task {
  id: string;
  opportunityId: string;
  title: string;
  description: string;
  assignedOwner: string;
  deadline: string | null;
  deadlineTimezone: string | null;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Evaluation {
  id: string;
  proposalId: string;
  criterionId: string;
  criterion: string;
  sourceDescription: string;
  officialWeight: number | null;
  assessment: string;
  strengths: string[];
  gaps: string[];
  evidenceIds: string[];
  missingInformation: string[];
  improvementSuggestions: string[];
  isAdvisory: boolean;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  entityType: string;
  entityId: string;
  description: string;
  timestamp: string;
}

export interface AmendmentAnalysis {
  id: string;
  opportunityId: string;
  sourceDocumentId: string;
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
  createdAt: string;
  reviewed: boolean;
}

export interface BidPilotState {
  schemaVersion: number;
  activeRole: DemoRole;
  selectedOpportunityId: string | null;
  organizations: Organization[];
  opportunities: Opportunity[];
  sourceDocuments: SourceDocument[];
  requirements: Requirement[];
  evaluationCriteria: EvaluationCriterion[];
  evidence: Evidence[];
  eligibilityAssessments: EligibilityAssessment[];
  complianceRecords: ComplianceRecord[];
  proposals: Proposal[];
  proposalSections: ProposalSection[];
  proposalVersions: ProposalVersion[];
  tasks: Task[];
  evaluations: Evaluation[];
  amendmentAnalyses: AmendmentAnalysis[];
  auditEvents: AuditEvent[];
}

export interface ReadinessCategoryScore {
  key: string;
  label: string;
  weight: number;
  normalizedWeight: number | null;
  numerator: number;
  denominator: number;
  score: number | null;
  applicable: boolean;
  exclusionReason: string | null;
}

export interface ReadinessBlocker {
  id: string;
  type: 'MANDATORY_COMPLIANCE' | 'MANDATORY_DOCUMENT_EVIDENCE';
  requirementId: string;
  title: string;
  status: string;
  detail: string;
}

export interface ReadinessReport {
  overallScore: number | null;
  statusLabel: string;
  categories: ReadinessCategoryScore[];
  blockers: ReadinessBlocker[];
  missingEvidenceRequirementIds: string[];
  incompleteSectionNames: string[];
  pendingApprovalSectionNames: string[];
  recommendedActions: string[];
}

export const STANDARD_PROPOSAL_SECTIONS = [
  'Executive Summary',
  'Organization Background',
  'Understanding of the Assignment',
  'Technical Approach',
  'Methodology',
  'Implementation Plan',
  'Work Plan and Timeline',
  'Team and Qualifications',
  'Previous Experience',
  'Risk Management',
  'Monitoring and Evaluation',
  'Budget Narrative',
  'Sustainability',
  'Conclusion',
] as const;

export const MANDATORY_DISCLAIMER =
  'BidPilot AI provides AI-assisted analysis and drafting. AI-generated information may be incomplete or incorrect. Users must verify source requirements, eligibility, evidence, financial information, and final proposal content. BidPilot AI does not guarantee awards, provide legal or financial certification, or automatically submit applications.';
