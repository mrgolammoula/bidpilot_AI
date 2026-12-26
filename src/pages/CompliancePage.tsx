import { useEffect, useMemo, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import {
  EmptyState,
  NoticeBanner,
  PageHeader,
  formatLabel,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link, useRouter } from '../lib/router';
import { matchEvidenceWithAi } from '../services/aiService';
import { isEvidenceExpired, isEvidenceValidForOrg } from '../services/readiness';
import type { ComplianceStatus } from '../types/domain';

const COMPLIANCE_STATUSES: ComplianceStatus[] = [
  'NOT_REVIEWED',
  'NEEDS_VERIFICATION',
  'COMPLIANT',
  'PARTIALLY_COMPLIANT',
  'NON_COMPLIANT',
  'NOT_APPLICABLE',
];

const FILTERS = [
  { id: 'ALL', label: 'All' },
  { id: 'unresolved_mandatory', label: 'Unresolved Mandatory' },
  { id: 'MANDATORY', label: 'Mandatory' },
  { id: 'OPTIONAL', label: 'Optional' },
  { id: 'NOT_REVIEWED', label: 'Not Reviewed' },
  { id: 'NEEDS_VERIFICATION', label: 'Needs Verification' },
  { id: 'COMPLIANT', label: 'Compliant' },
  { id: 'PARTIALLY_COMPLIANT', label: 'Partially Compliant' },
  { id: 'NON_COMPLIANT', label: 'Non-Compliant' },
];

export function CompliancePage() {
  const { search } = useRouter();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const {
    state,
    selectedOpportunity,
    ensureComplianceRecords,
    upsertComplianceRecord,
    getValidEvidenceForOrg,
  } = useAppData();

  const [filter, setFilter] = useState(params.get('filter') || 'ALL');
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [draftStatus, setDraftStatus] = useState<ComplianceStatus>('NOT_REVIEWED');
  const [draftOwner, setDraftOwner] = useState('');
  const [draftNotes, setDraftNotes] = useState('');
  const [draftEvIds, setDraftEvIds] = useState<string[]>([]);
  const [matching, setMatching] = useState(false);
  const [matchSuggestions, setMatchSuggestions] = useState<Record<string, { evidenceIds: string[]; explanation: string; limitations: string[] }>>({});
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'warning'; message: string } | null>(null);

  useEffect(() => {
    if (selectedOpportunity) {
      ensureComplianceRecords(selectedOpportunity.id);
    }
  }, [selectedOpportunity, ensureComplianceRecords]);

  if (!selectedOpportunity) {
    return (
      <EmptyState
        title="No opportunity selected"
        description="Create or select an opportunity to manage its compliance matrix."
      />
    );
  }

  const confirmedReqs = state.requirements.filter(
    (r) => r.opportunityId === selectedOpportunity.id && r.reviewStatus === 'CONFIRMED',
  );
  const compByReq = new Map(
    state.complianceRecords.filter((c) => c.opportunityId === selectedOpportunity.id).map((c) => [c.requirementId, c]),
  );
  const validEvidence = getValidEvidenceForOrg(selectedOpportunity.organizationId);
  const allOrgEvidence = state.evidence.filter((e) => e.organizationId === selectedOpportunity.organizationId);

  const unresolvedMandatoryCount = confirmedReqs.filter((r) => {
    if (!r.mandatory) return false;
    const status = compByReq.get(r.id)?.status ?? 'NOT_REVIEWED';
    return status !== 'COMPLIANT' && status !== 'NOT_APPLICABLE';
  }).length;

  const filtered = confirmedReqs.filter((r) => {
    const status = compByReq.get(r.id)?.status ?? 'NOT_REVIEWED';
    if (filter === 'ALL') return true;
    if (filter === 'unresolved_mandatory') return r.mandatory && status !== 'COMPLIANT' && status !== 'NOT_APPLICABLE';
    if (filter === 'MANDATORY') return r.mandatory;
    if (filter === 'OPTIONAL') return !r.mandatory;
    return status === filter;
  });

  const openEditor = (reqId: string) => {
    const rec = compByReq.get(reqId);
    setEditingReqId(reqId);
    setDraftStatus(rec?.status ?? 'NOT_REVIEWED');
    setDraftOwner(rec?.assignedOwner ?? '');
    setDraftNotes(rec?.notes ?? '');
    setDraftEvIds(rec?.evidenceIds ?? []);
  };

  const handleSave = (reqId: string) => {
    const res = upsertComplianceRecord({
      opportunityId: selectedOpportunity.id,
      requirementId: reqId,
      status: draftStatus,
      evidenceIds: draftEvIds,
      assignedOwner: draftOwner,
      notes: draftNotes,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Failed to save compliance update.' });
      return;
    }
    setEditingReqId(null);
    setFeedback({ tone: 'success', message: 'Compliance record updated. Readiness score recalculated.' });
  };

  const handleSuggestEvidence = async () => {
    setFeedback(null);
    if (confirmedReqs.length === 0 || validEvidence.length === 0) {
      setFeedback({
        tone: 'warning',
        message: 'Confirm at least one requirement and approve at least one non-expired evidence record first.',
      });
      return;
    }
    setMatching(true);
    try {
      const res = await matchEvidenceWithAi(confirmedReqs, validEvidence);
      const next: typeof matchSuggestions = {};
      for (const m of res.matches) {
        next[m.requirementId] = {
          evidenceIds: m.evidenceIds,
          explanation: m.matchExplanation,
          limitations: m.limitations,
        };
      }
      setMatchSuggestions(next);
      setFeedback({
        tone: 'success',
        message: `Generated evidence match suggestions for ${res.matches.length} requirement(s). Review before applying to compliance records.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'warning',
        message: `${err instanceof Error ? err.message : 'AI evidence matching failed.'} You can link evidence manually using Edit on each row.`,
      });
    } finally {
      setMatching(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Compliance Matrix"
        description={`Track compliance status, owners, notes, and verified evidence for every confirmed requirement in "${selectedOpportunity.title}".`}
        actions={
          <button
            type="button"
            disabled={matching || confirmedReqs.length === 0}
            onClick={handleSuggestEvidence}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60"
          >
            {matching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-teal-700" />}
            {matching ? 'Matching...' : 'Suggest Evidence Matches'}
          </button>
        }
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {unresolvedMandatoryCount > 0 && (
        <NoticeBanner tone="warning" title={`${unresolvedMandatoryCount} Unresolved Mandatory Requirement(s)`}>
          Mandatory requirements that are not marked Compliant trigger submission blockers regardless of overall readiness percentage.{' '}
          <button
            type="button"
            onClick={() => setFilter('unresolved_mandatory')}
            className="font-semibold underline underline-offset-2"
          >
            Filter unresolved mandatory items
          </button>
        </NoticeBanner>
      )}

      {/* Segmented interactive filter tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              filter === f.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No requirements match this filter"
          description="Confirm requirements in the Document Analyzer or choose another filter."
          action={
            <Link to="/app/analyzer" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
              Open Analyzer
            </Link>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Requirement</th>
                <th className="px-4 py-3">Category / Priority</th>
                <th className="px-4 py-3">Evidence</th>
                <th className="px-4 py-3">Compliance Status</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Updated</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((req) => {
                const rec = compByReq.get(req.id);
                const status = rec?.status ?? 'NOT_REVIEWED';
                const linkedEv = (rec?.evidenceIds ?? []).map((eid) => state.evidence.find((e) => e.id === eid)).filter(Boolean);
                const suggestion = matchSuggestions[req.id];

                return (
                  <tr key={req.id} className="align-top hover:bg-slate-50">
                    <td className="max-w-[300px] px-4 py-3.5">
                      <p className="font-medium text-slate-900">{req.description}</p>
                      <p className="mt-1 text-xs text-slate-500">{req.sourceLocation || 'Source location unspecified'}</p>
                      {rec?.notes && <p className="mt-1 text-xs text-slate-600">Note: {rec.notes}</p>}
                      {suggestion && (
                        <div className="mt-2 rounded border border-teal-200 bg-teal-50 p-2 text-xs text-teal-900">
                          <p className="font-semibold">AI Match Suggestion</p>
                          <p className="mt-0.5">{suggestion.explanation}</p>
                          {suggestion.evidenceIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                upsertComplianceRecord({
                                  opportunityId: selectedOpportunity.id,
                                  requirementId: req.id,
                                  status: rec?.status ?? 'NOT_REVIEWED',
                                  evidenceIds: Array.from(new Set([...(rec?.evidenceIds ?? []), ...suggestion.evidenceIds])),
                                  assignedOwner: rec?.assignedOwner ?? 'Unassigned',
                                  notes: rec?.notes ?? '',
                                });
                                setFeedback({ tone: 'success', message: 'Attached suggested approved evidence.' });
                              }}
                              className="mt-1 font-semibold underline"
                            >
                              Attach {suggestion.evidenceIds.length} suggested record(s)
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <p>{formatLabel(req.category)}</p>
                      <p className={req.mandatory ? 'font-semibold text-navy-900' : 'text-slate-500'}>
                        {formatLabel(req.priority)}
                      </p>
                    </td>
                    <td className="max-w-[210px] px-4 py-3.5 text-xs">
                      {linkedEv.length === 0 ? (
                        <span className="text-slate-400">None linked</span>
                      ) : (
                        <ul className="space-y-1">
                          {linkedEv.map((ev) => {
                            if (!ev) return null;
                            const valid = isEvidenceValidForOrg(ev, selectedOpportunity.organizationId);
                            return (
                              <li key={ev.id} className={valid ? 'text-teal-800' : 'text-red-700'}>
                                {ev.title} {!valid && `(${formatLabel(ev.verificationStatus)}${isEvidenceExpired(ev) ? ' / Expired' : ''})`}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </td>
                    <td className={`px-4 py-3.5 text-xs ${statusTextColor(status)}`}>{formatLabel(status)}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{rec?.assignedOwner || 'Unassigned'}</td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-500">
                      {rec ? new Date(rec.updatedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditor(req.id)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit compliance modal */}
      {editingReqId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">Update Compliance Record</h3>
            <p className="text-xs text-slate-600">
              {confirmedReqs.find((r) => r.id === editingReqId)?.description}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Status</label>
                <select
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as ComplianceStatus)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {COMPLIANCE_STATUSES.map((s) => (
                    <option key={s} value={s}>{formatLabel(s)}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Assigned Owner</label>
                <input
                  value={draftOwner}
                  onChange={(e) => setDraftOwner(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Notes</label>
              <textarea
                rows={3}
                value={draftNotes}
                onChange={(e) => setDraftNotes(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-700">Supporting Evidence (only Approved &amp; non-expired count toward readiness)</p>
              <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-3">
                {allOrgEvidence.map((ev) => {
                  const valid = isEvidenceValidForOrg(ev, selectedOpportunity.organizationId);
                  return (
                    <label key={ev.id} className="flex items-start gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={draftEvIds.includes(ev.id)}
                        onChange={() =>
                          setDraftEvIds((prev) =>
                            prev.includes(ev.id) ? prev.filter((x) => x !== ev.id) : [...prev, ev.id],
                          )
                        }
                        className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300"
                      />
                      <span className={valid ? 'text-slate-800' : 'text-slate-500'}>
                        {ev.title}{' '}
                        <span className={valid ? 'text-teal-700 font-medium' : 'text-amber-700 font-medium'}>
                          ({valid ? 'Approved' : isEvidenceExpired(ev) ? 'Expired' : formatLabel(ev.verificationStatus)})
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setEditingReqId(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleSave(editingReqId)}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                Save Compliance Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
