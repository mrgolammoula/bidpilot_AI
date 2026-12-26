import type {
  BidPilotState,
  Evidence,
  ReadinessBlocker,
  ReadinessCategoryScore,
  ReadinessReport,
} from '../types/domain';

export function isEvidenceExpired(evidence: Evidence, now: Date = new Date()): boolean {
  if (evidence.verificationStatus === 'EXPIRED') return true;
  if (!evidence.expiryDate) return false;
  const expiry = new Date(evidence.expiryDate);
  if (Number.isNaN(expiry.getTime())) return false;
  // Compare end of expiry day in UTC for date-only strings
  const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(evidence.expiryDate.trim());
  if (isDateOnly) {
    expiry.setUTCHours(23, 59, 59, 999);
  }
  return expiry.getTime() < now.getTime();
}

export function isEvidenceValidForOrg(
  evidence: Evidence | undefined,
  organizationId: string,
  now: Date = new Date(),
): boolean {
  if (!evidence) return false;
  if (evidence.organizationId !== organizationId) return false;
  if (evidence.verificationStatus !== 'APPROVED') return false;
  return !isEvidenceExpired(evidence, now);
}

export function calculateReadiness(state: BidPilotState, opportunityId: string): ReadinessReport {
  const opportunity = state.opportunities.find((o) => o.id === opportunityId);
  if (!opportunity) {
    return {
      overallScore: null,
      statusLabel: 'Not Calculated',
      categories: [],
      blockers: [],
      missingEvidenceRequirementIds: [],
      incompleteSectionNames: [],
      pendingApprovalSectionNames: [],
      recommendedActions: ['Select an existing opportunity to calculate readiness.'],
    };
  }

  const now = new Date();
  const orgId = opportunity.organizationId;
  const confirmedReqs = state.requirements.filter(
    (r) => r.opportunityId === opportunityId && r.reviewStatus === 'CONFIRMED',
  );
  const complianceByReq = new Map(
    state.complianceRecords.filter((c) => c.opportunityId === opportunityId).map((c) => [c.requirementId, c]),
  );
  const evidenceMap = new Map(state.evidence.map((e) => [e.id, e]));

  const hasValidEvidence = (evidenceIds: string[]): boolean =>
    evidenceIds.some((id) => isEvidenceValidForOrg(evidenceMap.get(id), orgId, now));

  const getStatus = (reqId: string) => complianceByReq.get(reqId)?.status ?? 'NOT_REVIEWED';
  const getEvidenceIds = (reqId: string) => complianceByReq.get(reqId)?.evidenceIds ?? [];

  // 8.1 Mandatory compliance (40%)
  const applicableMandatory = confirmedReqs.filter((r) => r.mandatory && getStatus(r.id) !== 'NOT_APPLICABLE');
  const compliantMandatory = applicableMandatory.filter((r) => getStatus(r.id) === 'COMPLIANT');

  // 8.2 Evidence completeness (25%)
  const evidenceRequiring = confirmedReqs.filter(
    (r) => (r.requiresEvidence || r.category === 'DOCUMENT') && getStatus(r.id) !== 'NOT_APPLICABLE',
  );
  const withValidEvidence = evidenceRequiring.filter((r) => hasValidEvidence(getEvidenceIds(r.id)));
  const missingEvidenceRequirementIds = evidenceRequiring
    .filter((r) => !hasValidEvidence(getEvidenceIds(r.id)))
    .map((r) => r.id);

  // 8.3 Required documents (15%)
  const applicableMandatoryDocs = confirmedReqs.filter(
    (r) => r.mandatory && r.category === 'DOCUMENT' && getStatus(r.id) !== 'NOT_APPLICABLE',
  );
  const completeMandatoryDocs = applicableMandatoryDocs.filter(
    (r) => getStatus(r.id) === 'COMPLIANT' && hasValidEvidence(getEvidenceIds(r.id)),
  );

  // 8.4 & 8.5 Proposal sections (10% completion, 10% human approval)
  const proposal = state.proposals.find((p) => p.opportunityId === opportunityId && p.status !== 'ARCHIVED');
  const configuredSections = proposal
    ? state.proposalSections.filter((s) => s.proposalId === proposal.id)
    : [];
  const completedSections = configuredSections.filter((s) => s.content.trim().length > 0);
  const approvedSections = configuredSections.filter((s) => s.reviewStatus === 'APPROVED');

  const rawCategories: Array<{
    key: string;
    label: string;
    weight: number;
    numerator: number;
    denominator: number;
    exclusionReason: string;
  }> = [
    {
      key: 'mandatoryCompliance',
      label: 'Mandatory compliance',
      weight: 40,
      numerator: compliantMandatory.length,
      denominator: applicableMandatory.length,
      exclusionReason: 'No applicable confirmed mandatory requirements found.',
    },
    {
      key: 'evidenceCompleteness',
      label: 'Evidence completeness',
      weight: 25,
      numerator: withValidEvidence.length,
      denominator: evidenceRequiring.length,
      exclusionReason: 'No applicable requirements designated as requiring supporting evidence.',
    },
    {
      key: 'requiredDocuments',
      label: 'Required documents',
      weight: 15,
      numerator: completeMandatoryDocs.length,
      denominator: applicableMandatoryDocs.length,
      exclusionReason: 'No applicable mandatory document requirements configured.',
    },
    {
      key: 'proposalCompletion',
      label: 'Proposal section completion',
      weight: 10,
      numerator: completedSections.length,
      denominator: configuredSections.length,
      exclusionReason: 'No proposal sections have been created for this opportunity yet.',
    },
    {
      key: 'humanReview',
      label: 'Human review and approval',
      weight: 10,
      numerator: approvedSections.length,
      denominator: configuredSections.length,
      exclusionReason: 'No proposal sections have been created for human approval yet.',
    },
  ];

  const totalApplicableWeight = rawCategories
    .filter((c) => c.denominator > 0)
    .reduce((sum, c) => sum + c.weight, 0);

  const categories: ReadinessCategoryScore[] = rawCategories.map((c) => {
    const applicable = c.denominator > 0;
    const score = applicable ? (c.numerator / c.denominator) * 100 : null;
    const normalizedWeight = applicable && totalApplicableWeight > 0 ? c.weight / totalApplicableWeight : null;
    return {
      key: c.key,
      label: c.label,
      weight: c.weight,
      normalizedWeight,
      numerator: c.numerator,
      denominator: c.denominator,
      score: score !== null ? Math.round(score * 10) / 10 : null,
      applicable,
      exclusionReason: applicable ? null : c.exclusionReason,
    };
  });

  const overallScore =
    totalApplicableWeight > 0
      ? Math.round(
          categories.reduce((sum, c) => {
            if (c.score === null || c.normalizedWeight === null) return sum;
            return sum + c.score * c.normalizedWeight;
          }, 0),
        )
      : null;

  // 8.7 Mandatory blockers (independent from readiness score)
  const blockers: ReadinessBlocker[] = [];
  for (const req of applicableMandatory) {
    const status = getStatus(req.id);
    const evIds = getEvidenceIds(req.id);
    if (status !== 'COMPLIANT') {
      blockers.push({
        id: `blocker-comp-${req.id}`,
        type: 'MANDATORY_COMPLIANCE',
        requirementId: req.id,
        title: req.description,
        status,
        detail: `Mandatory requirement is currently marked ${status.replace(/_/g, ' ')}.`,
      });
    } else if (req.category === 'DOCUMENT' && !hasValidEvidence(evIds)) {
      blockers.push({
        id: `blocker-doc-${req.id}`,
        type: 'MANDATORY_DOCUMENT_EVIDENCE',
        requirementId: req.id,
        title: req.description,
        status: 'MISSING_APPROVED_EVIDENCE',
        detail: 'Mandatory document is marked COMPLIANT but lacks an approved, non-expired evidence record.',
      });
    }
  }

  const incompleteSectionNames = configuredSections.filter((s) => s.content.trim().length === 0).map((s) => s.name);
  const pendingApprovalSectionNames = configuredSections
    .filter((s) => s.reviewStatus !== 'APPROVED')
    .map((s) => s.name);

  const recommendedActions: string[] = [];
  if (blockers.length > 0) {
    recommendedActions.push(`Resolve ${blockers.length} mandatory submission blocker(s) in the Compliance Matrix.`);
  }
  if (missingEvidenceRequirementIds.length > 0) {
    recommendedActions.push(
      `Attach approved, non-expired evidence to ${missingEvidenceRequirementIds.length} requirement(s) via Knowledge Library.`,
    );
  }
  if (incompleteSectionNames.length > 0) {
    recommendedActions.push(`Draft or complete ${incompleteSectionNames.length} empty proposal section(s).`);
  }
  if (pendingApprovalSectionNames.length > 0) {
    recommendedActions.push(`Complete human review and approval for ${pendingApprovalSectionNames.length} proposal section(s).`);
  }
  if (recommendedActions.length === 0 && overallScore === 100) {
    recommendedActions.push('All tracked items appear complete. Perform a final human verification before external submission.');
  } else if (overallScore === null) {
    recommendedActions.push('Analyze a source document or add confirmed requirements to begin readiness calculation.');
  }

  const statusLabel =
    overallScore === null
      ? 'Not Calculated'
      : blockers.length > 0
        ? 'Blocked — Mandatory Items Unresolved'
        : overallScore >= 90
          ? 'Preparation Nearly Complete'
          : overallScore >= 60
            ? 'In Progress'
            : 'Early Preparation';

  return {
    overallScore,
    statusLabel,
    categories,
    blockers,
    missingEvidenceRequirementIds,
    incompleteSectionNames,
    pendingApprovalSectionNames,
    recommendedActions,
  };
}
