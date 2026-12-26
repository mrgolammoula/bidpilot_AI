import { useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import {
  EmptyState,
  NoticeBanner,
  PageHeader,
  formatLabel,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { assessEligibilityWithAi } from '../services/aiService';
import { isEvidenceValidForOrg } from '../services/readiness';
import type { EligibilityResult } from '../types/domain';

export function EligibilityPage() {
  const {
    state,
    activeOrganization,
    selectedOpportunity,
    getValidEvidenceForOrg,
    saveEligibilityAssessment,
  } = useAppData();

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'warning'; message: string } | null>(null);
  const [editingReqId, setEditingReqId] = useState<string | null>(null);
  const [manualResult, setManualResult] = useState<EligibilityResult>('NEEDS_VERIFICATION');
  const [manualExplanation, setManualExplanation] = useState('');
  const [manualMissing, setManualMissing] = useState('');
  const [manualAction, setManualAction] = useState('');
  const [manualEvIds, setManualEvIds] = useState<string[]>([]);

  if (!selectedOpportunity) {
    return (
      <EmptyState
        title="No opportunity selected"
        description="Select or create an opportunity to assess organizational eligibility."
      />
    );
  }

  const eligibilityReqs = state.requirements.filter(
    (r) => r.opportunityId === selectedOpportunity.id && r.reviewStatus === 'CONFIRMED' && r.category === 'ELIGIBILITY',
  );
  const approvedEvidence = getValidEvidenceForOrg(selectedOpportunity.organizationId);

  const handleRunAiAssessment = async () => {
    setFeedback(null);
    if (eligibilityReqs.length === 0) {
      setFeedback({ tone: 'warning', message: 'No confirmed ELIGIBILITY requirements exist for this opportunity.' });
      return;
    }
    setLoading(true);
    try {
      const res = await assessEligibilityWithAi(activeOrganization, eligibilityReqs, approvedEvidence);
      for (const item of res.assessments) {
        saveEligibilityAssessment({
          opportunityId: selectedOpportunity.id,
          requirementId: item.requirementId,
          result: item.result,
          explanation: item.explanation,
          evidenceIds: item.evidenceIds,
          missingInformation: item.missingInformation,
          recommendedAction: item.recommendedAction,
        });
      }
      setFeedback({
        tone: 'success',
        message: `Completed eligibility assessment for ${res.assessments.length} requirement(s). Compliance statuses were not modified automatically.`,
      });
    } catch (err) {
      setFeedback({
        tone: 'warning',
        message: `${err instanceof Error ? err.message : 'AI assessment failed.'} You can enter or update reviewer decisions manually below.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const openManualEditor = (reqId: string) => {
    const existing = state.eligibilityAssessments.find(
      (a) => a.opportunityId === selectedOpportunity.id && a.requirementId === reqId,
    );
    setEditingReqId(reqId);
    setManualResult(existing?.result ?? 'NEEDS_VERIFICATION');
    setManualExplanation(existing?.explanation ?? '');
    setManualMissing(existing?.missingInformation.join('\n') ?? '');
    setManualAction(existing?.recommendedAction ?? '');
    setManualEvIds(existing?.evidenceIds ?? []);
  };

  const handleSaveManual = (reqId: string) => {
    const validIds = manualEvIds.filter((eid) =>
      isEvidenceValidForOrg(
        state.evidence.find((e) => e.id === eid),
        selectedOpportunity.organizationId,
      ),
    );
    if (manualResult === 'PASS' && validIds.length === 0) {
      setFeedback({
        tone: 'warning',
        message: 'A PASS assessment requires at least one linked APPROVED, non-expired evidence record. Saving as NEEDS_VERIFICATION instead.',
      });
      saveEligibilityAssessment({
        opportunityId: selectedOpportunity.id,
        requirementId: reqId,
        result: 'NEEDS_VERIFICATION',
        explanation: manualExplanation || 'Insufficient approved evidence to mark PASS.',
        evidenceIds: validIds,
        missingInformation: manualMissing
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .concat(['Link at least one approved, non-expired evidence record before marking PASS.']),
        recommendedAction: manualAction,
      });
    } else {
      saveEligibilityAssessment({
        opportunityId: selectedOpportunity.id,
        requirementId: reqId,
        result: manualResult,
        explanation: manualExplanation,
        evidenceIds: validIds,
        missingInformation: manualMissing.split('\n').map((s) => s.trim()).filter(Boolean),
        recommendedAction: manualAction,
      });
      setFeedback({ tone: 'success', message: 'Saved manual eligibility decision.' });
    }
    setEditingReqId(null);
  };

  const counts = {
    pass: 0,
    fail: 0,
    verify: 0,
    unassessed: 0,
  };
  for (const r of eligibilityReqs) {
    const a = state.eligibilityAssessments.find((x) => x.opportunityId === selectedOpportunity.id && x.requirementId === r.id);
    if (!a) counts.unassessed += 1;
    else if (a.result === 'PASS') counts.pass += 1;
    else if (a.result === 'FAIL') counts.fail += 1;
    else counts.verify += 1;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Eligibility Checker"
        description={`Assess confirmed eligibility requirements for "${selectedOpportunity.title}". Eligibility is tracked independently from proposal compliance.`}
        actions={
          <button
            type="button"
            disabled={loading || eligibilityReqs.length === 0}
            onClick={handleRunAiAssessment}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            {loading ? 'Assessing...' : 'Run AI Eligibility Check'}
          </button>
        }
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-600">Pass</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-teal-700">{counts.pass}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-600">Needs Verification</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-amber-700">{counts.verify}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-600">Fail</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-red-700">{counts.fail}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-600">Not Yet Assessed</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-700">{counts.unassessed}</p>
        </div>
      </div>

      <NoticeBanner tone="info" title="Separation Rule">
        Eligibility results never automatically modify Compliance Matrix statuses. An eligible organization must still prove full requirement compliance. Only APPROVED, non-expired evidence ({approvedEvidence.length} available) counts as verified support.
      </NoticeBanner>

      {eligibilityReqs.length === 0 ? (
        <EmptyState
          title="No confirmed eligibility requirements"
          description="Use the Document Analyzer to extract or manually add requirements with the ELIGIBILITY category."
        />
      ) : (
        <div className="space-y-4">
          {eligibilityReqs.map((req) => {
            const assessment = state.eligibilityAssessments.find(
              (a) => a.opportunityId === selectedOpportunity.id && a.requirementId === req.id,
            );
            const isEditing = editingReqId === req.id;

            return (
              <div key={req.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{req.description}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatLabel(req.priority)} · {req.sourceLocation || 'Location unspecified'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <span className={`text-xs ${assessment ? statusTextColor(assessment.result) : 'text-slate-500'}`}>
                      {assessment ? formatLabel(assessment.result) : 'Not Assessed'}
                    </span>
                    <button
                      type="button"
                      onClick={() => (isEditing ? setEditingReqId(null) : openManualEditor(req.id))}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {isEditing ? 'Close' : 'Review Decision'}
                    </button>
                  </div>
                </div>

                {req.sourceExcerpt && (
                  <p className="text-xs italic text-slate-600">Source: “{req.sourceExcerpt}”</p>
                )}

                {assessment && !isEditing && (
                  <div className="grid gap-3 border-t border-slate-200 pt-3 text-xs text-slate-700 md:grid-cols-2">
                    <div>
                      <p className="font-semibold text-slate-800">Explanation</p>
                      <p className="mt-1 leading-relaxed">{assessment.explanation || '—'}</p>
                      <p className="mt-2 font-semibold text-slate-800">Supporting Approved Evidence</p>
                      {assessment.evidenceIds.length === 0 ? (
                        <p className="mt-0.5 text-slate-500">No approved evidence linked.</p>
                      ) : (
                        <ul className="mt-1 space-y-0.5">
                          {assessment.evidenceIds.map((eid) => {
                            const ev = state.evidence.find((e) => e.id === eid);
                            return <li key={eid}>• {ev ? ev.title : eid}</li>;
                          })}
                        </ul>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">Missing Information</p>
                      {assessment.missingInformation.length === 0 ? (
                        <p className="mt-0.5 text-slate-500">None flagged.</p>
                      ) : (
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-amber-800">
                          {assessment.missingInformation.map((m, idx) => <li key={idx}>{m}</li>)}
                        </ul>
                      )}
                      <p className="mt-2 font-semibold text-slate-800">Recommended Action</p>
                      <p className="mt-0.5">{assessment.recommendedAction || '—'}</p>
                      <p className="mt-2 text-slate-500">
                        Reviewer: {assessment.reviewer} · {new Date(assessment.reviewedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                )}

                {isEditing && (
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div className="grid gap-3 md:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Result</label>
                        <select
                          value={manualResult}
                          onChange={(e) => setManualResult(e.target.value as EligibilityResult)}
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="NEEDS_VERIFICATION">Needs Verification</option>
                          <option value="PASS">Pass (requires approved evidence)</option>
                          <option value="FAIL">Fail</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700">Recommended Action</label>
                        <input
                          value={manualAction}
                          onChange={(e) => setManualAction(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Explanation</label>
                      <textarea
                        rows={2}
                        value={manualExplanation}
                        onChange={(e) => setManualExplanation(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">Missing Information (one item per line)</label>
                      <textarea
                        rows={2}
                        value={manualMissing}
                        onChange={(e) => setManualMissing(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-700">Link Approved Non-Expired Evidence</p>
                      <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
                        {approvedEvidence.map((ev) => (
                          <label key={ev.id} className="flex items-center gap-2 text-xs text-slate-700">
                            <input
                              type="checkbox"
                              checked={manualEvIds.includes(ev.id)}
                              onChange={() =>
                                setManualEvIds((prev) =>
                                  prev.includes(ev.id) ? prev.filter((x) => x !== ev.id) : [...prev, ev.id],
                                )
                              }
                              className="h-3.5 w-3.5 rounded border-slate-300"
                            />
                            <span>{ev.title}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingReqId(null)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveManual(req.id)}
                        className="rounded-lg bg-navy-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-navy-800"
                      >
                        Save Decision
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
