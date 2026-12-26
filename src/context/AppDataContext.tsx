import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedState } from '../data/seedData';
import { getAiStatus } from '../services/aiService';
import { calculateReadiness, isEvidenceValidForOrg } from '../services/readiness';
import {
  exportStateAsJson,
  generateId,
  loadState,
  nowIso,
  saveState,
  validateStateSchema,
} from '../services/repository';
import type {
  AmendmentAnalysis,
  AuditEvent,
  BidPilotState,
  ComplianceRecord,
  ComplianceStatus,
  DemoRole,
  EligibilityAssessment,
  EligibilityResult,
  Evaluation,
  EvaluationCriterion,
  Evidence,
  EvidenceCategory,
  EvidenceVerificationStatus,
  Opportunity,
  OpportunityStatus,
  OpportunityType,
  Organization,
  ProcessingStatus,
  Proposal,
  ProposalSection,
  ProposalStatus,
  ProposalVersion,
  ReadinessReport,
  Requirement,
  RequirementCategory,
  RequirementPriority,
  RequirementReviewStatus,
  SectionClaim,
  SectionReviewStatus,
  SourceDocument,
  Task,
  TaskStatus,
} from '../types/domain';
import { STANDARD_PROPOSAL_SECTIONS } from '../types/domain';

interface MutationResult<T = void> {
  ok: boolean;
  error?: string;
  data?: T;
}

interface AppDataContextValue {
  state: BidPilotState;
  storageWarning: string | null;
  aiConfigured: boolean | null;
  aiModel: string | null;
  activeOrganization: Organization;
  selectedOpportunity: Opportunity | null;
  setSelectedOpportunityId: (id: string | null) => void;
  setActiveRole: (role: DemoRole) => void;
  getReadiness: (opportunityId: string) => ReadinessReport;
  getValidEvidenceForOrg: (orgId: string) => Evidence[];
  updateOrganization: (patch: Partial<Pick<Organization, 'name' | 'type' | 'location' | 'description' | 'profile'>>) => MutationResult;
  // Opportunities
  createOpportunity: (input: {
    title: string;
    type: OpportunityType;
    issuer: string;
    description: string;
    deadline: string | null;
    deadlineTimezone: string | null;
    fundingAmount: number | null;
    currency: string | null;
  }) => MutationResult<Opportunity>;
  updateOpportunity: (
    id: string,
    patch: Partial<Omit<Opportunity, 'id' | 'organizationId' | 'createdAt'>>,
    confirmExternalSubmission?: boolean,
  ) => MutationResult;
  archiveOpportunity: (id: string) => MutationResult;
  deleteOpportunity: (id: string) => MutationResult;
  // Source documents
  addSourceDocument: (input: {
    opportunityId: string;
    name: string;
    type: string;
    extractedText: string;
    sourceNotes?: string;
    processingStatus?: ProcessingStatus;
  }) => MutationResult<SourceDocument>;
  updateSourceDocumentStatus: (id: string, status: ProcessingStatus, sourceNotes?: string) => MutationResult;
  // Requirements & criteria
  confirmExtractedRequirements: (input: {
    opportunityId: string;
    sourceDocumentId: string | null;
    requirements: Array<{
      description: string;
      category: RequirementCategory;
      priority: RequirementPriority;
      mandatory: boolean;
      requiresEvidence?: boolean;
      sourceExcerpt: string;
      sourceLocation: string | null;
      confidence: number | null;
    }>;
    criteria?: Array<{
      description: string;
      officialWeight: number | null;
      sourceExcerpt: string;
    }>;
  }) => MutationResult<Requirement[]>;
  addManualRequirement: (input: {
    opportunityId: string;
    sourceDocumentId: string | null;
    description: string;
    category: RequirementCategory;
    priority: RequirementPriority;
    requiresEvidence: boolean;
    sourceExcerpt: string;
    sourceLocation: string | null;
  }) => MutationResult<Requirement>;
  updateRequirementStatus: (id: string, reviewStatus: RequirementReviewStatus) => MutationResult;
  updateRequirement: (id: string, patch: Partial<Pick<Requirement, 'description' | 'category' | 'priority' | 'mandatory' | 'requiresEvidence' | 'sourceExcerpt' | 'sourceLocation' | 'reviewStatus'>>) => MutationResult;
  addEvaluationCriterion: (input: {
    opportunityId: string;
    description: string;
    officialWeight: number | null;
    sourceExcerpt: string;
  }) => MutationResult<EvaluationCriterion>;
  // Amendment
  saveAmendmentAnalysis: (input: Omit<AmendmentAnalysis, 'id' | 'createdAt' | 'reviewed'>) => MutationResult<AmendmentAnalysis>;
  markAmendmentReviewed: (id: string) => MutationResult;
  // Evidence
  createEvidence: (input: {
    title: string;
    category: EvidenceCategory;
    description: string;
    source: string;
    owner: string;
    expiryDate: string | null;
  }) => MutationResult<Evidence>;
  updateEvidence: (id: string, patch: Partial<Pick<Evidence, 'title' | 'category' | 'description' | 'source' | 'owner' | 'expiryDate'>>) => MutationResult;
  setEvidenceStatus: (id: string, status: EvidenceVerificationStatus) => MutationResult;
  deleteEvidence: (id: string) => MutationResult;
  // Eligibility
  saveEligibilityAssessment: (input: {
    opportunityId: string;
    requirementId: string;
    result: EligibilityResult;
    explanation: string;
    evidenceIds: string[];
    missingInformation: string[];
    recommendedAction: string;
  }) => MutationResult<EligibilityAssessment>;
  // Compliance
  upsertComplianceRecord: (input: {
    opportunityId: string;
    requirementId: string;
    status: ComplianceStatus;
    evidenceIds: string[];
    assignedOwner: string;
    notes: string;
  }) => MutationResult<ComplianceRecord>;
  ensureComplianceRecords: (opportunityId: string) => void;
  // Proposals
  createProposal: (opportunityId: string, title: string, includeAllStandard?: boolean) => MutationResult<Proposal>;
  updateProposalStatus: (proposalId: string, status: ProposalStatus) => MutationResult;
  ensureProposalSection: (proposalId: string, sectionName: string) => MutationResult<ProposalSection>;
  saveProposalSection: (input: {
    sectionId: string;
    content: string;
    evidenceIds: string[];
    requirementIds: string[];
    claims?: SectionClaim[];
    missingInformation?: string[];
    reviewStatus: SectionReviewStatus;
    createVersionSnapshot?: boolean;
    changeDescription?: string;
  }) => MutationResult;
  createProposalVersion: (proposalId: string, changeDescription: string) => MutationResult<ProposalVersion>;
  restoreProposalVersion: (proposalId: string, versionId: string) => MutationResult;
  // Evaluations
  saveEvaluationBatch: (
    proposalId: string,
    items: Array<{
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
    }>,
  ) => MutationResult<Evaluation[]>;
  // Tasks
  createTask: (input: {
    opportunityId: string;
    title: string;
    description: string;
    assignedOwner: string;
    deadline: string | null;
    deadlineTimezone: string | null;
  }) => MutationResult<Task>;
  updateTask: (id: string, patch: Partial<Pick<Task, 'title' | 'description' | 'assignedOwner' | 'deadline' | 'deadlineTimezone' | 'status'>>) => MutationResult;
  deleteTask: (id: string) => MutationResult;
  // Data management
  exportData: () => void;
  importDataJson: (rawJson: string) => { ok: true; state: BidPilotState } | { ok: false; error: string };
  applyImportedState: (nextState: BidPilotState) => MutationResult;
  resetDemoData: () => MutationResult;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadState(), []);
  const [state, setState] = useState<BidPilotState>(initial.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(initial.warning);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [aiModel, setAiModel] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getAiStatus().then((res) => {
      if (active) {
        setAiConfigured(res.configured);
        setAiModel(res.model);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const commit = useCallback(
    (updater: (prev: BidPilotState) => BidPilotState, audit?: Omit<AuditEvent, 'id' | 'timestamp' | 'actor'>): MutationResult => {
      let writeError: string | null = null;
      setState((prev) => {
        const updated = updater(prev);
        const withAudit: BidPilotState = audit
          ? {
              ...updated,
              auditEvents: [
                {
                  id: generateId('aud'),
                  actor: prev.activeRole,
                  action: audit.action,
                  entityType: audit.entityType,
                  entityId: audit.entityId,
                  description: audit.description,
                  timestamp: nowIso(),
                },
                ...updated.auditEvents,
              ],
            }
          : updated;
        const saved = saveState(withAudit);
        if (!saved.ok) {
          writeError = saved.error;
        }
        return withAudit;
      });
      if (writeError) {
        setStorageWarning(`Could not persist changes to browser storage: ${writeError}`);
      }
      return { ok: true };
    },
    [],
  );

  const activeOrganization = state.organizations[0];
  const selectedOpportunity = useMemo(() => {
    if (state.selectedOpportunityId) {
      const found = state.opportunities.find((o) => o.id === state.selectedOpportunityId);
      if (found) return found;
    }
    return state.opportunities.find((o) => o.status !== 'ARCHIVED') ?? state.opportunities[0] ?? null;
  }, [state.opportunities, state.selectedOpportunityId]);

  const setSelectedOpportunityId = useCallback(
    (id: string | null) => {
      commit((prev) => ({ ...prev, selectedOpportunityId: id }));
    },
    [commit],
  );

  const setActiveRole = useCallback(
    (role: DemoRole) => {
      commit(
        (prev) => ({ ...prev, activeRole: role }),
        {
          action: 'ROLE_SWITCHED',
          entityType: 'Session',
          entityId: role,
          description: `Switched demonstration role view to ${role} (non-security demo mode).`,
        },
      );
    },
    [commit],
  );

  const getReadiness = useCallback((opportunityId: string) => calculateReadiness(state, opportunityId), [state]);

  const getValidEvidenceForOrg = useCallback(
    (orgId: string) => state.evidence.filter((e) => isEvidenceValidForOrg(e, orgId)),
    [state.evidence],
  );

  const updateOrganization: AppDataContextValue['updateOrganization'] = useCallback(
    (patch) => {
      const target = state.organizations[0];
      if (!target) return { ok: false, error: 'Organization record not found.' };
      if (patch.name !== undefined && !patch.name.trim()) {
        return { ok: false, error: 'Organization name is required.' };
      }
      commit(
        (prev) => ({
          ...prev,
          organizations: prev.organizations.map((org) =>
            org.id === target.id ? { ...org, ...patch, updatedAt: nowIso() } : org,
          ),
        }),
        {
          action: 'ORGANIZATION_UPDATED',
          entityType: 'Organization',
          entityId: target.id,
          description: `Updated organization profile for ${patch.name?.trim() || target.name}.`,
        },
      );
      return { ok: true };
    },
    [commit, state.organizations],
  );

  const createOpportunity: AppDataContextValue['createOpportunity'] = useCallback(
    (input) => {
      if (!input.title.trim() || !input.issuer.trim()) {
        return { ok: false, error: 'Title and issuer are required.' };
      }
      if (!activeOrganization) {
        return { ok: false, error: 'No active organization exists.' };
      }
      const ts = nowIso();
      const opp: Opportunity = {
        id: generateId('opp'),
        organizationId: activeOrganization.id,
        title: input.title.trim(),
        type: input.type,
        issuer: input.issuer.trim(),
        description: input.description.trim(),
        deadline: input.deadline && input.deadline.trim() ? input.deadline.trim() : null,
        deadlineTimezone: input.deadlineTimezone && input.deadlineTimezone.trim() ? input.deadlineTimezone.trim() : null,
        fundingAmount: typeof input.fundingAmount === 'number' && Number.isFinite(input.fundingAmount) ? input.fundingAmount : null,
        currency: input.currency && input.currency.trim() ? input.currency.trim().toUpperCase() : null,
        status: 'DRAFT',
        createdAt: ts,
        updatedAt: ts,
      };
      commit(
        (prev) => ({
          ...prev,
          selectedOpportunityId: opp.id,
          opportunities: [opp, ...prev.opportunities],
        }),
        {
          action: 'OPPORTUNITY_CREATED',
          entityType: 'Opportunity',
          entityId: opp.id,
          description: `Created opportunity "${opp.title}" (${opp.type}) issued by ${opp.issuer}.`,
        },
      );
      return { ok: true, data: opp };
    },
    [activeOrganization, commit],
  );

  const updateOpportunity: AppDataContextValue['updateOpportunity'] = useCallback(
    (id, patch, confirmExternalSubmission) => {
      const existing = state.opportunities.find((o) => o.id === id);
      if (!existing) return { ok: false, error: 'Opportunity not found.' };
      if (patch.title !== undefined && !patch.title.trim()) {
        return { ok: false, error: 'Opportunity title cannot be empty.' };
      }
      if (patch.status === 'SUBMITTED_EXTERNALLY' && !confirmExternalSubmission) {
        return {
          ok: false,
          error: 'Explicit confirmation is required before marking an opportunity as submitted externally.',
        };
      }
      commit(
        (prev) => ({
          ...prev,
          opportunities: prev.opportunities.map((o) =>
            o.id === id ? { ...o, ...patch, updatedAt: nowIso() } : o,
          ),
        }),
        {
          action: patch.status === 'SUBMITTED_EXTERNALLY' ? 'OPPORTUNITY_SUBMITTED_EXTERNALLY' : 'OPPORTUNITY_UPDATED',
          entityType: 'Opportunity',
          entityId: id,
          description:
            patch.status === 'SUBMITTED_EXTERNALLY'
              ? `User confirmed external submission for "${existing.title}" outside BidPilot AI.`
              : `Updated opportunity "${patch.title?.trim() || existing.title}".`,
        },
      );
      return { ok: true };
    },
    [commit, state.opportunities],
  );

  const archiveOpportunity: AppDataContextValue['archiveOpportunity'] = useCallback(
    (id) => {
      const existing = state.opportunities.find((o) => o.id === id);
      if (!existing) return { ok: false, error: 'Opportunity not found.' };
      commit(
        (prev) => ({
          ...prev,
          opportunities: prev.opportunities.map((o) =>
            o.id === id ? { ...o, status: 'ARCHIVED' as OpportunityStatus, updatedAt: nowIso() } : o,
          ),
        }),
        {
          action: 'OPPORTUNITY_ARCHIVED',
          entityType: 'Opportunity',
          entityId: id,
          description: `Archived opportunity "${existing.title}". Associated records were preserved.`,
        },
      );
      return { ok: true };
    },
    [commit, state.opportunities],
  );

  const deleteOpportunity: AppDataContextValue['deleteOpportunity'] = useCallback(
    (id) => {
      const existing = state.opportunities.find((o) => o.id === id);
      if (!existing) return { ok: false, error: 'Opportunity not found.' };
      const hasLinked =
        state.requirements.some((r) => r.opportunityId === id) ||
        state.proposals.some((p) => p.opportunityId === id) ||
        state.tasks.some((t) => t.opportunityId === id) ||
        state.sourceDocuments.some((d) => d.opportunityId === id);
      if (hasLinked) {
        return {
          ok: false,
          error: 'Cannot delete an opportunity with linked documents, requirements, proposals, or tasks. Archive it instead to preserve traceability.',
        };
      }
      commit(
        (prev) => ({
          ...prev,
          selectedOpportunityId: prev.selectedOpportunityId === id ? null : prev.selectedOpportunityId,
          opportunities: prev.opportunities.filter((o) => o.id !== id),
        }),
        {
          action: 'OPPORTUNITY_DELETED',
          entityType: 'Opportunity',
          entityId: id,
          description: `Deleted empty opportunity "${existing.title}".`,
        },
      );
      return { ok: true };
    },
    [commit, state.opportunities, state.proposals, state.requirements, state.sourceDocuments, state.tasks],
  );

  const addSourceDocument: AppDataContextValue['addSourceDocument'] = useCallback(
    (input) => {
      const opp = state.opportunities.find((o) => o.id === input.opportunityId);
      if (!opp) return { ok: false, error: 'Selected opportunity does not exist.' };
      if (!input.name.trim()) return { ok: false, error: 'Document name is required.' };
      const existingVersions = state.sourceDocuments.filter((d) => d.opportunityId === input.opportunityId);
      const nextVersion = existingVersions.length > 0 ? Math.max(...existingVersions.map((d) => d.version)) + 1 : 1;
      const doc: SourceDocument = {
        id: generateId('doc'),
        opportunityId: input.opportunityId,
        name: input.name.trim(),
        type: input.type || 'text/plain',
        extractedText: input.extractedText,
        version: nextVersion,
        uploadedAt: nowIso(),
        processingStatus: input.processingStatus ?? 'UPLOADED',
        sourceNotes: input.sourceNotes?.trim() || '',
      };
      commit(
        (prev) => ({
          ...prev,
          sourceDocuments: [doc, ...prev.sourceDocuments],
        }),
        {
          action: nextVersion > 1 ? 'AMENDMENT_DOCUMENT_ADDED' : 'DOCUMENT_ADDED',
          entityType: 'SourceDocument',
          entityId: doc.id,
          description: `Saved source document "${doc.name}" (v${doc.version}) for "${opp.title}".`,
        },
      );
      return { ok: true, data: doc };
    },
    [commit, state.opportunities, state.sourceDocuments],
  );

  const updateSourceDocumentStatus: AppDataContextValue['updateSourceDocumentStatus'] = useCallback(
    (id, status, sourceNotes) => {
      commit((prev) => ({
        ...prev,
        sourceDocuments: prev.sourceDocuments.map((d) =>
          d.id === id ? { ...d, processingStatus: status, sourceNotes: sourceNotes ?? d.sourceNotes } : d,
        ),
      }));
      return { ok: true };
    },
    [commit],
  );

  const confirmExtractedRequirements: AppDataContextValue['confirmExtractedRequirements'] = useCallback(
    (input) => {
      const opp = state.opportunities.find((o) => o.id === input.opportunityId);
      if (!opp) return { ok: false, error: 'Opportunity not found.' };
      const ts = nowIso();
      const createdReqs: Requirement[] = input.requirements.map((item) => ({
        id: generateId('req'),
        opportunityId: input.opportunityId,
        sourceDocumentId: input.sourceDocumentId,
        description: item.description.trim(),
        category: item.category,
        priority: item.priority,
        mandatory: item.priority === 'MANDATORY' ? true : item.mandatory,
        requiresEvidence:
          item.requiresEvidence ?? (item.category === 'DOCUMENT' || item.category === 'ELIGIBILITY' || item.category === 'FINANCIAL'),
        sourceExcerpt: item.sourceExcerpt,
        sourceLocation: item.sourceLocation,
        confidence: item.confidence,
        reviewStatus: 'CONFIRMED',
        createdAt: ts,
        updatedAt: ts,
      }));
      const createdCriteria: EvaluationCriterion[] = (input.criteria ?? []).map((c) => ({
        id: generateId('crit'),
        opportunityId: input.opportunityId,
        sourceDocumentId: input.sourceDocumentId,
        description: c.description.trim(),
        officialWeight: c.officialWeight,
        sourceExcerpt: c.sourceExcerpt,
        createdAt: ts,
      }));
      const defaultCompliance: ComplianceRecord[] = createdReqs.map((r) => ({
        id: generateId('comp'),
        opportunityId: input.opportunityId,
        requirementId: r.id,
        status: 'NOT_REVIEWED',
        evidenceIds: [],
        assignedOwner: 'Unassigned',
        notes: '',
        updatedAt: ts,
      }));

      commit(
        (prev) => ({
          ...prev,
          requirements: [...prev.requirements, ...createdReqs],
          complianceRecords: [...prev.complianceRecords, ...defaultCompliance],
          evaluationCriteria: [...prev.evaluationCriteria, ...createdCriteria],
          opportunities: prev.opportunities.map((o) =>
            o.id === opp.id && o.status === 'DRAFT' ? { ...o, status: 'IN_PROGRESS', updatedAt: ts } : o,
          ),
        }),
        {
          action: 'REQUIREMENTS_CONFIRMED',
          entityType: 'Opportunity',
          entityId: opp.id,
          description: `Confirmed ${createdReqs.length} requirement(s) and ${createdCriteria.length} evaluation criterion/criteria for "${opp.title}".`,
        },
      );
      return { ok: true, data: createdReqs };
    },
    [commit, state.opportunities],
  );

  const addManualRequirement: AppDataContextValue['addManualRequirement'] = useCallback(
    (input) => {
      const opp = state.opportunities.find((o) => o.id === input.opportunityId);
      if (!opp) return { ok: false, error: 'Opportunity not found.' };
      if (!input.description.trim()) return { ok: false, error: 'Requirement description is required.' };
      const ts = nowIso();
      const req: Requirement = {
        id: generateId('req'),
        opportunityId: input.opportunityId,
        sourceDocumentId: input.sourceDocumentId,
        description: input.description.trim(),
        category: input.category,
        priority: input.priority,
        mandatory: input.priority === 'MANDATORY',
        requiresEvidence: input.requiresEvidence,
        sourceExcerpt: input.sourceExcerpt.trim(),
        sourceLocation: input.sourceLocation?.trim() || null,
        confidence: null,
        reviewStatus: 'CONFIRMED',
        createdAt: ts,
        updatedAt: ts,
      };
      const comp: ComplianceRecord = {
        id: generateId('comp'),
        opportunityId: input.opportunityId,
        requirementId: req.id,
        status: 'NOT_REVIEWED',
        evidenceIds: [],
        assignedOwner: 'Unassigned',
        notes: '',
        updatedAt: ts,
      };
      commit(
        (prev) => ({
          ...prev,
          requirements: [...prev.requirements, req],
          complianceRecords: [...prev.complianceRecords, comp],
        }),
        {
          action: 'REQUIREMENT_CREATED_MANUAL',
          entityType: 'Requirement',
          entityId: req.id,
          description: `Added manual ${req.priority.toLowerCase()} requirement to "${opp.title}".`,
        },
      );
      return { ok: true, data: req };
    },
    [commit, state.opportunities],
  );

  const updateRequirementStatus: AppDataContextValue['updateRequirementStatus'] = useCallback(
    (id, reviewStatus) => {
      const req = state.requirements.find((r) => r.id === id);
      if (!req) return { ok: false, error: 'Requirement not found.' };
      commit(
        (prev) => ({
          ...prev,
          requirements: prev.requirements.map((r) => (r.id === id ? { ...r, reviewStatus, updatedAt: nowIso() } : r)),
        }),
        {
          action: 'REQUIREMENT_REVIEW_UPDATED',
          entityType: 'Requirement',
          entityId: id,
          description: `Set requirement review status to ${reviewStatus}.`,
        },
      );
      return { ok: true };
    },
    [commit, state.requirements],
  );

  const updateRequirement: AppDataContextValue['updateRequirement'] = useCallback(
    (id, patch) => {
      const req = state.requirements.find((r) => r.id === id);
      if (!req) return { ok: false, error: 'Requirement not found.' };
      commit(
        (prev) => ({
          ...prev,
          requirements: prev.requirements.map((r) => (r.id === id ? { ...r, ...patch, updatedAt: nowIso() } : r)),
        }),
        {
          action: 'REQUIREMENT_UPDATED',
          entityType: 'Requirement',
          entityId: id,
          description: `Updated requirement "${(patch.description ?? req.description).slice(0, 72)}".`,
        },
      );
      return { ok: true };
    },
    [commit, state.requirements],
  );

  const addEvaluationCriterion: AppDataContextValue['addEvaluationCriterion'] = useCallback(
    (input) => {
      const opp = state.opportunities.find((o) => o.id === input.opportunityId);
      if (!opp) return { ok: false, error: 'Opportunity not found.' };
      if (!input.description.trim()) return { ok: false, error: 'Criterion description is required.' };
      const crit: EvaluationCriterion = {
        id: generateId('crit'),
        opportunityId: input.opportunityId,
        sourceDocumentId: null,
        description: input.description.trim(),
        officialWeight: input.officialWeight,
        sourceExcerpt: input.sourceExcerpt.trim(),
        createdAt: nowIso(),
      };
      commit(
        (prev) => ({
          ...prev,
          evaluationCriteria: [...prev.evaluationCriteria, crit],
        }),
        {
          action: 'CRITERION_ADDED',
          entityType: 'EvaluationCriterion',
          entityId: crit.id,
          description: `Added evaluation criterion "${crit.description}" to "${opp.title}".`,
        },
      );
      return { ok: true, data: crit };
    },
    [commit, state.opportunities],
  );

  const saveAmendmentAnalysis: AppDataContextValue['saveAmendmentAnalysis'] = useCallback(
    (input) => {
      const record: AmendmentAnalysis = {
        ...input,
        id: generateId('amd'),
        createdAt: nowIso(),
        reviewed: false,
      };
      commit(
        (prev) => ({
          ...prev,
          amendmentAnalyses: [record, ...prev.amendmentAnalyses],
        }),
        {
          action: 'AMENDMENT_ANALYZED',
          entityType: 'AmendmentAnalysis',
          entityId: record.id,
          description: `Analyzed amendment document (${record.newRequirements.length} new, ${record.modifiedRequirements.length} modified items flagged for human review).`,
        },
      );
      return { ok: true, data: record };
    },
    [commit],
  );

  const markAmendmentReviewed: AppDataContextValue['markAmendmentReviewed'] = useCallback(
    (id) => {
      commit(
        (prev) => ({
          ...prev,
          amendmentAnalyses: prev.amendmentAnalyses.map((a) => (a.id === id ? { ...a, reviewed: true } : a)),
        }),
        {
          action: 'AMENDMENT_REVIEWED',
          entityType: 'AmendmentAnalysis',
          entityId: id,
          description: 'Marked amendment comparison as reviewed by human.',
        },
      );
      return { ok: true };
    },
    [commit],
  );

  const createEvidence: AppDataContextValue['createEvidence'] = useCallback(
    (input) => {
      if (!input.title.trim() || !input.description.trim()) {
        return { ok: false, error: 'Title and description are required.' };
      }
      if (!activeOrganization) return { ok: false, error: 'No active organization exists.' };
      const ev: Evidence = {
        id: generateId('ev'),
        organizationId: activeOrganization.id,
        title: input.title.trim(),
        category: input.category,
        description: input.description.trim(),
        source: input.source.trim() || 'Manual Entry',
        sourceDocumentId: null,
        verificationStatus: 'DRAFT',
        owner: input.owner.trim() || state.activeRole,
        createdAt: nowIso(),
        verifiedAt: null,
        expiryDate: input.expiryDate && input.expiryDate.trim() ? input.expiryDate.trim() : null,
      };
      commit(
        (prev) => ({
          ...prev,
          evidence: [ev, ...prev.evidence],
        }),
        {
          action: 'EVIDENCE_CREATED',
          entityType: 'Evidence',
          entityId: ev.id,
          description: `Created draft evidence "${ev.title}". Pending human verification.`,
        },
      );
      return { ok: true, data: ev };
    },
    [activeOrganization, commit, state.activeRole],
  );

  const updateEvidence: AppDataContextValue['updateEvidence'] = useCallback(
    (id, patch) => {
      const existing = state.evidence.find((e) => e.id === id);
      if (!existing) return { ok: false, error: 'Evidence record not found.' };
      commit(
        (prev) => ({
          ...prev,
          evidence: prev.evidence.map((e) => (e.id === id ? { ...e, ...patch } : e)),
        }),
        {
          action: 'EVIDENCE_UPDATED',
          entityType: 'Evidence',
          entityId: id,
          description: `Updated evidence "${patch.title?.trim() || existing.title}".`,
        },
      );
      return { ok: true };
    },
    [commit, state.evidence],
  );

  const setEvidenceStatus: AppDataContextValue['setEvidenceStatus'] = useCallback(
    (id, status) => {
      const existing = state.evidence.find((e) => e.id === id);
      if (!existing) return { ok: false, error: 'Evidence record not found.' };
      commit(
        (prev) => ({
          ...prev,
          evidence: prev.evidence.map((e) =>
            e.id === id
              ? {
                  ...e,
                  verificationStatus: status,
                  verifiedAt: status === 'APPROVED' ? nowIso() : e.verifiedAt,
                }
              : e,
          ),
        }),
        {
          action: `EVIDENCE_${status}`,
          entityType: 'Evidence',
          entityId: id,
          description: `Changed verification status of "${existing.title}" to ${status}.`,
        },
      );
      return { ok: true };
    },
    [commit, state.evidence],
  );

  const deleteEvidence: AppDataContextValue['deleteEvidence'] = useCallback(
    (id) => {
      const existing = state.evidence.find((e) => e.id === id);
      if (!existing) return { ok: false, error: 'Evidence record not found.' };
      const usedInCompliance = state.complianceRecords.some((c) => c.evidenceIds.includes(id));
      const usedInEligibility = state.eligibilityAssessments.some((a) => a.evidenceIds.includes(id));
      const usedInProposal = state.proposalSections.some((s) => s.evidenceIds.includes(id));
      if (usedInCompliance || usedInEligibility || usedInProposal) {
        return {
          ok: false,
          error: 'This evidence record is referenced by compliance, eligibility, or proposal records. Mark it REJECTED or EXPIRED instead of deleting to maintain traceability.',
        };
      }
      commit(
        (prev) => ({ ...prev, evidence: prev.evidence.filter((e) => e.id !== id) }),
        {
          action: 'EVIDENCE_DELETED',
          entityType: 'Evidence',
          entityId: id,
          description: `Deleted unreferenced evidence "${existing.title}".`,
        },
      );
      return { ok: true };
    },
    [commit, state.complianceRecords, state.eligibilityAssessments, state.evidence, state.proposalSections],
  );

  const saveEligibilityAssessment: AppDataContextValue['saveEligibilityAssessment'] = useCallback(
    (input) => {
      const opp = state.opportunities.find((o) => o.id === input.opportunityId);
      const req = state.requirements.find((r) => r.id === input.requirementId && r.opportunityId === input.opportunityId);
      if (!opp || !req) return { ok: false, error: 'Invalid opportunity or requirement relationship.' };
      const validEvIds = input.evidenceIds.filter((eid) =>
        isEvidenceValidForOrg(
          state.evidence.find((e) => e.id === eid),
          opp.organizationId,
        ),
      );
      const ts = nowIso();
      const existing = state.eligibilityAssessments.find(
        (a) => a.opportunityId === input.opportunityId && a.requirementId === input.requirementId,
      );
      const record: EligibilityAssessment = {
        id: existing ? existing.id : generateId('elig'),
        opportunityId: input.opportunityId,
        requirementId: input.requirementId,
        result: input.result,
        explanation: input.explanation,
        evidenceIds: validEvIds,
        missingInformation: input.missingInformation,
        recommendedAction: input.recommendedAction,
        reviewer: state.activeRole,
        reviewedAt: ts,
        updatedAt: ts,
      };
      commit(
        (prev) => ({
          ...prev,
          eligibilityAssessments: existing
            ? prev.eligibilityAssessments.map((a) => (a.id === existing.id ? record : a))
            : [...prev.eligibilityAssessments, record],
        }),
        {
          action: 'ELIGIBILITY_ASSESSED',
          entityType: 'EligibilityAssessment',
          entityId: record.id,
          description: `Recorded eligibility result ${record.result} for requirement "${req.description.slice(0, 60)}".`,
        },
      );
      return { ok: true, data: record };
    },
    [commit, state.activeRole, state.eligibilityAssessments, state.evidence, state.opportunities, state.requirements],
  );

  const upsertComplianceRecord: AppDataContextValue['upsertComplianceRecord'] = useCallback(
    (input) => {
      const opp = state.opportunities.find((o) => o.id === input.opportunityId);
      const req = state.requirements.find((r) => r.id === input.requirementId && r.opportunityId === input.opportunityId);
      if (!opp || !req) return { ok: false, error: 'Invalid opportunity or requirement relationship.' };
      // Verify evidence belongs to org
      for (const eid of input.evidenceIds) {
        const ev = state.evidence.find((e) => e.id === eid);
        if (!ev || ev.organizationId !== opp.organizationId) {
          return { ok: false, error: `Invalid evidence reference (${eid}) for this organization.` };
        }
      }
      const existing = state.complianceRecords.find(
        (c) => c.opportunityId === input.opportunityId && c.requirementId === input.requirementId,
      );
      const record: ComplianceRecord = {
        id: existing ? existing.id : generateId('comp'),
        opportunityId: input.opportunityId,
        requirementId: input.requirementId,
        status: input.status,
        evidenceIds: input.evidenceIds,
        assignedOwner: input.assignedOwner.trim() || 'Unassigned',
        notes: input.notes,
        updatedAt: nowIso(),
      };
      commit(
        (prev) => ({
          ...prev,
          complianceRecords: existing
            ? prev.complianceRecords.map((c) => (c.id === existing.id ? record : c))
            : [...prev.complianceRecords, record],
        }),
        {
          action: 'COMPLIANCE_UPDATED',
          entityType: 'ComplianceRecord',
          entityId: record.id,
          description: `Updated compliance status to ${record.status} for "${req.description.slice(0, 60)}".`,
        },
      );
      return { ok: true, data: record };
    },
    [commit, state.complianceRecords, state.evidence, state.opportunities, state.requirements],
  );

  const ensureComplianceRecords = useCallback(
    (opportunityId: string) => {
      const reqs = state.requirements.filter((r) => r.opportunityId === opportunityId && r.reviewStatus === 'CONFIRMED');
      const missing = reqs.filter(
        (r) => !state.complianceRecords.some((c) => c.opportunityId === opportunityId && c.requirementId === r.id),
      );
      if (missing.length === 0) return;
      const ts = nowIso();
      commit((prev) => ({
        ...prev,
        complianceRecords: [
          ...prev.complianceRecords,
          ...missing.map((r) => ({
            id: generateId('comp'),
            opportunityId,
            requirementId: r.id,
            status: 'NOT_REVIEWED' as ComplianceStatus,
            evidenceIds: [],
            assignedOwner: 'Unassigned',
            notes: '',
            updatedAt: ts,
          })),
        ],
      }));
    },
    [commit, state.complianceRecords, state.requirements],
  );

  const createProposal: AppDataContextValue['createProposal'] = useCallback(
    (opportunityId, title, includeAllStandard = false) => {
      const opp = state.opportunities.find((o) => o.id === opportunityId);
      if (!opp) return { ok: false, error: 'Opportunity not found.' };
      const ts = nowIso();
      const prop: Proposal = {
        id: generateId('prop'),
        opportunityId,
        title: title.trim() || `${opp.title} Proposal`,
        status: 'DRAFT',
        currentVersion: 1,
        createdAt: ts,
        updatedAt: ts,
      };
      const names = includeAllStandard
        ? [...STANDARD_PROPOSAL_SECTIONS]
        : ['Executive Summary', 'Organization Background', 'Technical Approach', 'Implementation Plan', 'Budget Narrative'];
      const sections: ProposalSection[] = names.map((name) => ({
        id: generateId('sec'),
        proposalId: prop.id,
        name,
        content: '',
        evidenceIds: [],
        requirementIds: [],
        claims: [],
        missingInformation: [],
        reviewStatus: 'DRAFT',
        updatedAt: ts,
      }));
      commit(
        (prev) => ({
          ...prev,
          proposals: [prop, ...prev.proposals],
          proposalSections: [...prev.proposalSections, ...sections],
        }),
        {
          action: 'PROPOSAL_CREATED',
          entityType: 'Proposal',
          entityId: prop.id,
          description: `Created proposal "${prop.title}" with ${sections.length} editable sections.`,
        },
      );
      return { ok: true, data: prop };
    },
    [commit, state.opportunities],
  );

  const updateProposalStatus: AppDataContextValue['updateProposalStatus'] = useCallback(
    (proposalId, status) => {
      const prop = state.proposals.find((p) => p.id === proposalId);
      if (!prop) return { ok: false, error: 'Proposal not found.' };
      commit(
        (prev) => ({
          ...prev,
          proposals: prev.proposals.map((p) => (p.id === proposalId ? { ...p, status, updatedAt: nowIso() } : p)),
        }),
        {
          action: 'PROPOSAL_STATUS_UPDATED',
          entityType: 'Proposal',
          entityId: proposalId,
          description: `Updated proposal "${prop.title}" status to ${status}.`,
        },
      );
      return { ok: true };
    },
    [commit, state.proposals],
  );

  const ensureProposalSection: AppDataContextValue['ensureProposalSection'] = useCallback(
    (proposalId, sectionName) => {
      const existing = state.proposalSections.find((s) => s.proposalId === proposalId && s.name === sectionName);
      if (existing) return { ok: true, data: existing };
      const sec: ProposalSection = {
        id: generateId('sec'),
        proposalId,
        name: sectionName,
        content: '',
        evidenceIds: [],
        requirementIds: [],
        claims: [],
        missingInformation: [],
        reviewStatus: 'DRAFT',
        updatedAt: nowIso(),
      };
      commit((prev) => ({
        ...prev,
        proposalSections: [...prev.proposalSections, sec],
      }));
      return { ok: true, data: sec };
    },
    [commit, state.proposalSections],
  );

  const saveProposalSection: AppDataContextValue['saveProposalSection'] = useCallback(
    (input) => {
      const sec = state.proposalSections.find((s) => s.id === input.sectionId);
      if (!sec) return { ok: false, error: 'Proposal section not found.' };
      const prop = state.proposals.find((p) => p.id === sec.proposalId);
      if (!prop) return { ok: false, error: 'Parent proposal not found.' };
      const ts = nowIso();
      commit(
        (prev) => {
          const updatedSections = prev.proposalSections.map((s) =>
            s.id === input.sectionId
              ? {
                  ...s,
                  content: input.content,
                  evidenceIds: input.evidenceIds,
                  requirementIds: input.requirementIds,
                  claims: input.claims ?? s.claims,
                  missingInformation: input.missingInformation ?? s.missingInformation,
                  reviewStatus: input.reviewStatus,
                  updatedAt: ts,
                }
              : s,
          );
          let nextVersions = prev.proposalVersions;
          let nextPropVersion = prop.currentVersion;
          if (input.createVersionSnapshot) {
            nextPropVersion = prop.currentVersion + 1;
            const snapshot = updatedSections
              .filter((s) => s.proposalId === prop.id)
              .map((s) => ({
                name: s.name,
                content: s.content,
                evidenceIds: s.evidenceIds,
                requirementIds: s.requirementIds,
                reviewStatus: s.reviewStatus,
              }));
            nextVersions = [
              {
                id: generateId('ver'),
                proposalId: prop.id,
                versionNumber: nextPropVersion,
                sectionsSnapshot: snapshot,
                createdAt: ts,
                createdBy: prev.activeRole,
                changeDescription: input.changeDescription || `Saved section "${sec.name}".`,
              },
              ...prev.proposalVersions,
            ];
          }
          return {
            ...prev,
            proposalSections: updatedSections,
            proposalVersions: nextVersions,
            proposals: prev.proposals.map((p) =>
              p.id === prop.id ? { ...p, currentVersion: nextPropVersion, updatedAt: ts } : p,
            ),
          };
        },
        {
          action: input.reviewStatus === 'APPROVED' ? 'SECTION_APPROVED' : 'SECTION_SAVED',
          entityType: 'ProposalSection',
          entityId: sec.id,
          description:
            input.reviewStatus === 'APPROVED'
              ? `Human reviewer approved "${sec.name}" in "${prop.title}".`
              : `Saved "${sec.name}" (${input.reviewStatus}) in "${prop.title}".`,
        },
      );
      return { ok: true };
    },
    [commit, state.proposalSections, state.proposals],
  );

  const createProposalVersion: AppDataContextValue['createProposalVersion'] = useCallback(
    (proposalId, changeDescription) => {
      const prop = state.proposals.find((p) => p.id === proposalId);
      if (!prop) return { ok: false, error: 'Proposal not found.' };
      const nextNum = prop.currentVersion + 1;
      const snapshot = state.proposalSections
        .filter((s) => s.proposalId === proposalId)
        .map((s) => ({
          name: s.name,
          content: s.content,
          evidenceIds: s.evidenceIds,
          requirementIds: s.requirementIds,
          reviewStatus: s.reviewStatus,
        }));
      const ver: ProposalVersion = {
        id: generateId('ver'),
        proposalId,
        versionNumber: nextNum,
        sectionsSnapshot: snapshot,
        createdAt: nowIso(),
        createdBy: state.activeRole,
        changeDescription: changeDescription.trim() || `Manual snapshot v${nextNum}`,
      };
      commit(
        (prev) => ({
          ...prev,
          proposalVersions: [ver, ...prev.proposalVersions],
          proposals: prev.proposals.map((p) => (p.id === proposalId ? { ...p, currentVersion: nextNum, updatedAt: nowIso() } : p)),
        }),
        {
          action: 'PROPOSAL_VERSION_CREATED',
          entityType: 'ProposalVersion',
          entityId: ver.id,
          description: `Created version v${nextNum} snapshot for "${prop.title}".`,
        },
      );
      return { ok: true, data: ver };
    },
    [commit, state.activeRole, state.proposalSections, state.proposals],
  );

  const restoreProposalVersion: AppDataContextValue['restoreProposalVersion'] = useCallback(
    (proposalId, versionId) => {
      const ver = state.proposalVersions.find((v) => v.id === versionId && v.proposalId === proposalId);
      if (!ver) return { ok: false, error: 'Version snapshot not found.' };
      const ts = nowIso();
      commit(
        (prev) => ({
          ...prev,
          proposalSections: prev.proposalSections.map((sec) => {
            if (sec.proposalId !== proposalId) return sec;
            const snap = ver.sectionsSnapshot.find((s) => s.name === sec.name);
            if (!snap) return sec;
            return {
              ...sec,
              content: snap.content,
              evidenceIds: snap.evidenceIds,
              requirementIds: snap.requirementIds,
              reviewStatus: snap.reviewStatus === 'APPROVED' ? 'NEEDS_REVIEW' : snap.reviewStatus,
              updatedAt: ts,
            };
          }),
        }),
        {
          action: 'PROPOSAL_VERSION_RESTORED',
          entityType: 'Proposal',
          entityId: proposalId,
          description: `Restored content from version v${ver.versionNumber}. Restored sections require human re-approval.`,
        },
      );
      return { ok: true };
    },
    [commit, state.proposalVersions],
  );

  const saveEvaluationBatch: AppDataContextValue['saveEvaluationBatch'] = useCallback(
    (proposalId, items) => {
      const prop = state.proposals.find((p) => p.id === proposalId);
      if (!prop) return { ok: false, error: 'Proposal not found.' };
      const ts = nowIso();
      const created: Evaluation[] = items.map((item) => ({
        ...item,
        id: generateId('eval'),
        proposalId,
        createdAt: ts,
      }));
      commit(
        (prev) => ({
          ...prev,
          evaluations: [...created, ...prev.evaluations.filter((e) => e.proposalId !== proposalId)],
        }),
        {
          action: 'PROPOSAL_EVALUATED',
          entityType: 'Proposal',
          entityId: proposalId,
          description: `Saved ${created.length} advisory evaluation finding(s) for "${prop.title}".`,
        },
      );
      return { ok: true, data: created };
    },
    [commit, state.proposals],
  );

  const createTask: AppDataContextValue['createTask'] = useCallback(
    (input) => {
      if (!state.opportunities.some((o) => o.id === input.opportunityId)) {
        return { ok: false, error: 'Selected opportunity does not exist.' };
      }
      if (!input.title.trim()) return { ok: false, error: 'Task title is required.' };
      const ts = nowIso();
      const task: Task = {
        id: generateId('task'),
        opportunityId: input.opportunityId,
        title: input.title.trim(),
        description: input.description.trim(),
        assignedOwner: input.assignedOwner.trim() || 'Unassigned',
        deadline: input.deadline && input.deadline.trim() ? input.deadline.trim() : null,
        deadlineTimezone: input.deadlineTimezone && input.deadlineTimezone.trim() ? input.deadlineTimezone.trim() : null,
        status: 'TO_DO',
        createdAt: ts,
        updatedAt: ts,
      };
      commit(
        (prev) => ({ ...prev, tasks: [task, ...prev.tasks] }),
        {
          action: 'TASK_CREATED',
          entityType: 'Task',
          entityId: task.id,
          description: `Created task "${task.title}" assigned to ${task.assignedOwner}.`,
        },
      );
      return { ok: true, data: task };
    },
    [commit, state.opportunities],
  );

  const updateTask: AppDataContextValue['updateTask'] = useCallback(
    (id, patch) => {
      const existing = state.tasks.find((t) => t.id === id);
      if (!existing) return { ok: false, error: 'Task not found.' };
      commit(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch, updatedAt: nowIso() } : t)),
        }),
        {
          action: patch.status === 'COMPLETED' ? 'TASK_COMPLETED' : 'TASK_UPDATED',
          entityType: 'Task',
          entityId: id,
          description: `Updated task "${patch.title ?? existing.title}" (${patch.status ?? existing.status}).`,
        },
      );
      return { ok: true };
    },
    [commit, state.tasks],
  );

  const deleteTask: AppDataContextValue['deleteTask'] = useCallback(
    (id) => {
      const existing = state.tasks.find((t) => t.id === id);
      if (!existing) return { ok: false, error: 'Task not found.' };
      commit(
        (prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }),
        {
          action: 'TASK_DELETED',
          entityType: 'Task',
          entityId: id,
          description: `Deleted task "${existing.title}".`,
        },
      );
      return { ok: true };
    },
    [commit, state.tasks],
  );

  const exportData = useCallback(() => {
    exportStateAsJson(state);
    commit((prev) => prev, {
      action: 'DATA_EXPORTED',
      entityType: 'Repository',
      entityId: 'bidpilot_ai_state_v1',
      description: 'Exported workspace data as JSON file.',
    });
  }, [commit, state]);

  const importDataJson = useCallback((rawJson: string): { ok: true; state: BidPilotState } | { ok: false; error: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      return validateStateSchema(parsed);
    } catch (err) {
      return {
        ok: false,
        error: `Malformed JSON: ${err instanceof Error ? err.message : 'Unable to parse file.'}`,
      };
    }
  }, []);

  const applyImportedState: AppDataContextValue['applyImportedState'] = useCallback(
    (nextState) => {
      const saved = saveState(nextState);
      if (!saved.ok) {
        setStorageWarning(`Failed to save imported state: ${saved.error}`);
        return { ok: false, error: saved.error };
      }
      setState({
        ...nextState,
        auditEvents: [
          {
            id: generateId('aud'),
            actor: state.activeRole,
            action: 'DATA_IMPORTED',
            entityType: 'Repository',
            entityId: 'bidpilot_ai_state_v1',
            description: `Imported validated JSON dataset (${nextState.opportunities.length} opportunities, ${nextState.requirements.length} requirements).`,
            timestamp: nowIso(),
          },
          ...nextState.auditEvents,
        ],
      });
      return { ok: true };
    },
    [state.activeRole],
  );

  const resetDemoData: AppDataContextValue['resetDemoData'] = useCallback(() => {
    const seed = createSeedState();
    const withAudit: BidPilotState = {
      ...seed,
      auditEvents: [
        {
          id: generateId('aud'),
          actor: state.activeRole,
          action: 'DEMO_DATA_RESET',
          entityType: 'Repository',
          entityId: 'bidpilot_ai_state_v1',
          description: 'Reset workspace to the initial synthetic Northstar Community Services demonstration dataset.',
          timestamp: nowIso(),
        },
        ...seed.auditEvents,
      ],
    };
    const saved = saveState(withAudit);
    if (!saved.ok) {
      setStorageWarning(`Could not persist reset data: ${saved.error}`);
    } else {
      setStorageWarning(null);
    }
    setState(withAudit);
    return { ok: true };
  }, [state.activeRole]);

  const value: AppDataContextValue = {
    state,
    storageWarning,
    aiConfigured,
    aiModel,
    activeOrganization,
    selectedOpportunity,
    setSelectedOpportunityId,
    setActiveRole,
    getReadiness,
    getValidEvidenceForOrg,
    updateOrganization,
    createOpportunity,
    updateOpportunity,
    archiveOpportunity,
    deleteOpportunity,
    addSourceDocument,
    updateSourceDocumentStatus,
    confirmExtractedRequirements,
    addManualRequirement,
    updateRequirementStatus,
    updateRequirement,
    addEvaluationCriterion,
    saveAmendmentAnalysis,
    markAmendmentReviewed,
    createEvidence,
    updateEvidence,
    setEvidenceStatus,
    deleteEvidence,
    saveEligibilityAssessment,
    upsertComplianceRecord,
    ensureComplianceRecords,
    createProposal,
    updateProposalStatus,
    ensureProposalSection,
    saveProposalSection,
    createProposalVersion,
    restoreProposalVersion,
    saveEvaluationBatch,
    createTask,
    updateTask,
    deleteTask,
    exportData,
    importDataJson,
    applyImportedState,
    resetDemoData,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) {
    throw new Error('useAppData must be used inside AppDataProvider');
  }
  return ctx;
}
