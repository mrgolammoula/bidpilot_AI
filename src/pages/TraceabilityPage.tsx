import { useState } from 'react';
import { EmptyState, PageHeader, formatLabel, statusTextColor } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';

export function TraceabilityPage() {
  const { state, selectedOpportunity } = useAppData();
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);

  if (!selectedOpportunity) {
    return (
      <EmptyState
        title="No opportunity selected"
        description="Select or create an opportunity to inspect end-to-end requirement traceability."
      />
    );
  }

  const reqs = state.requirements.filter(
    (r) => r.opportunityId === selectedOpportunity.id && r.reviewStatus === 'CONFIRMED',
  );
  const activeReq = reqs.find((r) => r.id === selectedReqId) ?? reqs[0] ?? null;

  const sourceDoc = activeReq?.sourceDocumentId
    ? state.sourceDocuments.find((d) => d.id === activeReq.sourceDocumentId) ?? null
    : null;
  const eligibility = activeReq
    ? state.eligibilityAssessments.find((a) => a.opportunityId === selectedOpportunity.id && a.requirementId === activeReq.id) ?? null
    : null;
  const compliance = activeReq
    ? state.complianceRecords.find((c) => c.opportunityId === selectedOpportunity.id && c.requirementId === activeReq.id) ?? null
    : null;
  const linkedEvidenceIds = Array.from(
    new Set([...(eligibility?.evidenceIds ?? []), ...(compliance?.evidenceIds ?? [])]),
  );
  const linkedEvidence = linkedEvidenceIds
    .map((id) => state.evidence.find((e) => e.id === id))
    .filter(Boolean);
  const proposal = state.proposals.find((p) => p.opportunityId === selectedOpportunity.id && p.status !== 'ARCHIVED') ?? null;
  const linkedSections = proposal && activeReq
    ? state.proposalSections.filter((s) => s.proposalId === proposal.id && s.requirementIds.includes(activeReq.id))
    : [];
  const evals = proposal ? state.evaluations.filter((e) => e.proposalId === proposal.id) : [];

  const remainingActions: string[] = [];
  if (activeReq) {
    if (activeReq.category === 'ELIGIBILITY' && !eligibility) remainingActions.push('Run or record Eligibility Assessment.');
    if (!compliance || compliance.status === 'NOT_REVIEWED') remainingActions.push('Review and set Compliance status.');
    else if (activeReq.mandatory && compliance.status !== 'COMPLIANT' && compliance.status !== 'NOT_APPLICABLE') {
      remainingActions.push(`Resolve mandatory compliance (${formatLabel(compliance.status)}).`);
    }
    if ((activeReq.requiresEvidence || activeReq.category === 'DOCUMENT') && linkedEvidence.length === 0) {
      remainingActions.push('Attach approved supporting evidence.');
    }
    if (linkedSections.length === 0) remainingActions.push('Link this requirement to a proposal section.');
    if (linkedSections.some((s) => s.reviewStatus !== 'APPROVED')) remainingActions.push('Complete human review approval on linked proposal section(s).');
    if (evals.length === 0) remainingActions.push('Run advisory proposal evaluation.');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Requirement Traceability Engine"
        description={`Inspect real, live relationships from Source Document through Human Review for "${selectedOpportunity.title}". Missing links are reported honestly.`}
      />

      {reqs.length === 0 ? (
        <EmptyState
          title="No confirmed requirements to trace"
          description="Confirm requirements in the Document Analyzer first."
          action={
            <Link to="/app/analyzer" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white">
              Open Analyzer
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-4 space-y-1.5">
            <p className="px-2 pb-1 text-xs font-semibold text-slate-500">Confirmed Requirements ({reqs.length})</p>
            {reqs.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedReqId(r.id)}
                className={`w-full rounded-lg px-3 py-2.5 text-left text-xs transition-colors ${
                  activeReq?.id === r.id ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <p className="font-medium leading-snug">{r.description}</p>
                <p className={`mt-1 ${activeReq?.id === r.id ? 'text-slate-300' : 'text-slate-500'}`}>
                  {formatLabel(r.category)} · {formatLabel(r.priority)}
                </p>
              </button>
            ))}
          </aside>

          {activeReq && (
            <section className="space-y-4 lg:col-span-8">
              <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
                <div className="p-5">
                  <p className="text-xs font-semibold text-slate-500">01. Source Document</p>
                  {sourceDoc ? (
                    <>
                      <p className="mt-1 text-sm font-semibold text-slate-900">
                        {sourceDoc.name} <span className="font-mono text-xs text-slate-500">v{sourceDoc.version}</span>
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{activeReq.sourceLocation || 'Location unspecified'}</p>
                      {activeReq.sourceExcerpt && (
                        <p className="mt-2 text-xs italic text-slate-700">“{activeReq.sourceExcerpt}”</p>
                      )}
                    </>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">No source document linked (manual entry).</p>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold text-slate-500">02. Requirement Record</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{activeReq.description}</p>
                  <p className="mt-1 font-mono text-xs text-slate-500">
                    ID: {activeReq.id} · {formatLabel(activeReq.category)} · {formatLabel(activeReq.priority)} · {formatLabel(activeReq.reviewStatus)}
                  </p>
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold text-slate-500">03. Eligibility Assessment</p>
                  {eligibility ? (
                    <div className="mt-1 text-xs">
                      <span className={statusTextColor(eligibility.result)}>{formatLabel(eligibility.result)}</span>
                      <p className="mt-1 text-slate-700">{eligibility.explanation}</p>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">No eligibility assessment.</p>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold text-slate-500">04. Compliance Status</p>
                  {compliance ? (
                    <div className="mt-1 text-xs">
                      <span className={statusTextColor(compliance.status)}>{formatLabel(compliance.status)}</span>
                      <span className="text-slate-500"> · Owner: {compliance.assignedOwner}</span>
                      {compliance.notes && <p className="mt-1 text-slate-700">{compliance.notes}</p>}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-slate-500">No compliance record.</p>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold text-slate-500">05. Linked Evidence</p>
                  {linkedEvidence.length === 0 ? (
                    <p className="mt-1 text-xs text-slate-500">No supporting evidence.</p>
                  ) : (
                    <ul className="mt-1.5 space-y-1 text-xs">
                      {linkedEvidence.map((ev) => ev && (
                        <li key={ev.id} className="text-slate-800">
                          • {ev.title} — <span className={statusTextColor(ev.verificationStatus)}>{formatLabel(ev.verificationStatus)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold text-slate-500">06. Proposal Section &amp; Human Review</p>
                  {linkedSections.length === 0 ? (
                    <p className="mt-1 text-xs text-slate-500">No proposal section.</p>
                  ) : (
                    <ul className="mt-1.5 space-y-1 text-xs">
                      {linkedSections.map((sec) => (
                        <li key={sec.id}>
                          • <span className="font-medium text-slate-900">{sec.name}</span> —{' '}
                          <span className={statusTextColor(sec.reviewStatus)}>{formatLabel(sec.reviewStatus)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-xs font-semibold text-slate-500">07. Evaluation Status</p>
                  {evals.length === 0 ? (
                    <p className="mt-1 text-xs text-slate-500">Not yet evaluated.</p>
                  ) : (
                    <p className="mt-1 text-xs text-slate-700">
                      Proposal evaluated across {evals.length} advisory criterion finding(s).
                    </p>
                  )}
                </div>

                <div className="bg-slate-50 p-5">
                  <p className="text-xs font-semibold text-slate-700">Remaining Actions</p>
                  {remainingActions.length === 0 ? (
                    <p className="mt-1 text-xs font-medium text-teal-800">No remaining traceability gaps detected.</p>
                  ) : (
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-amber-900">
                      {remainingActions.map((a, idx) => <li key={idx}>{a}</li>)}
                    </ul>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
