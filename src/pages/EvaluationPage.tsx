import React, { useState } from 'react';
import { Loader2, Plus, Scale } from 'lucide-react';
import { EmptyState, NoticeBanner, PageHeader } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';
import { evaluateProposalWithAi } from '../services/aiService';

export function EvaluationPage() {
  const {
    state,
    selectedOpportunity,
    addEvaluationCriterion,
    saveEvaluationBatch,
  } = useAppData();

  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [blockers, setBlockers] = useState<string[]>([]);
  const [limitations, setLimitations] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'warning'; message: string } | null>(null);

  const [newCritDesc, setNewCritDesc] = useState('');
  const [newCritWeight, setNewCritWeight] = useState('');
  const [newCritExcerpt, setNewCritExcerpt] = useState('');

  if (!selectedOpportunity) {
    return (
      <EmptyState
        title="No opportunity selected"
        description="Select or create an opportunity to evaluate its proposal against criteria."
      />
    );
  }

  const criteria = state.evaluationCriteria.filter((c) => c.opportunityId === selectedOpportunity.id);
  const proposal = state.proposals.find((p) => p.opportunityId === selectedOpportunity.id && p.status !== 'ARCHIVED') ?? null;
  const sections = proposal ? state.proposalSections.filter((s) => s.proposalId === proposal.id) : [];
  const requirements = state.requirements.filter(
    (r) => r.opportunityId === selectedOpportunity.id && r.reviewStatus === 'CONFIRMED',
  );
  const savedEvaluations = proposal ? state.evaluations.filter((e) => e.proposalId === proposal.id) : [];

  const handleRunEvaluation = async () => {
    setFeedback(null);
    if (!proposal) {
      setFeedback({ tone: 'error', message: 'Create a proposal for this opportunity first.' });
      return;
    }
    if (criteria.length === 0) {
      setFeedback({ tone: 'warning', message: 'Add or extract at least one official evaluation criterion before running evaluation.' });
      return;
    }
    setLoading(true);
    try {
      const res = await evaluateProposalWithAi({
        opportunity: selectedOpportunity,
        criteria,
        requirements,
        sections,
      });
      setSummary(res.overallSummary);
      setBlockers(res.blockers);
      setLimitations(res.limitations);

      saveEvaluationBatch(
        proposal.id,
        res.criteria.map((item) => {
          const crit = criteria.find((c) => c.id === item.criterionId);
          return {
            criterionId: item.criterionId,
            criterion: crit?.description ?? item.criterionId,
            sourceDescription: crit?.sourceExcerpt ?? '',
            officialWeight: crit?.officialWeight ?? null,
            assessment: item.assessment,
            strengths: item.strengths,
            gaps: item.gaps,
            evidenceIds: [],
            missingInformation: item.missingInformation,
            improvementSuggestions: item.recommendations,
            isAdvisory: true,
          };
        }),
      );
      setFeedback({
        tone: 'success',
        message: 'Advisory evaluation completed and saved. Official weights were preserved without inventing scores.',
      });
    } catch (err) {
      setFeedback({
        tone: 'warning',
        message: `${err instanceof Error ? err.message : 'AI evaluation failed.'} You can still record manual criteria and review notes below.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddCriterion = (e: React.FormEvent) => {
    e.preventDefault();
    const w = newCritWeight.trim() ? Number(newCritWeight) : null;
    if (newCritWeight.trim() && (w === null || Number.isNaN(w))) {
      setFeedback({ tone: 'error', message: 'Official weight must be a valid number or left blank if unspecified.' });
      return;
    }
    const res = addEvaluationCriterion({
      opportunityId: selectedOpportunity.id,
      description: newCritDesc,
      officialWeight: w,
      sourceExcerpt: newCritExcerpt,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Could not add criterion.' });
      return;
    }
    setNewCritDesc('');
    setNewCritWeight('');
    setNewCritExcerpt('');
    setFeedback({ tone: 'success', message: 'Evaluation criterion added.' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Proposal Evaluation Lab"
        description={`Advisory review of saved proposal sections against official criteria for "${selectedOpportunity.title}". Evaluation does not guarantee funding or award success.`}
        actions={
          <button
            type="button"
            disabled={loading || !proposal || criteria.length === 0}
            onClick={handleRunEvaluation}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scale className="h-4 w-4" />}
            {loading ? 'Evaluating...' : 'Run Advisory Evaluation'}
          </button>
        }
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {!proposal && (
        <NoticeBanner tone="warning" title="Proposal Needed">
          No proposal exists yet for this opportunity.{' '}
          <Link to="/app/proposals" className="font-semibold underline">Create a proposal</Link> to run evaluation.
        </NoticeBanner>
      )}

      {/* Official criteria */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">Opportunity Evaluation Criteria ({criteria.length})</h2>
          <p className="text-xs text-slate-600">
            Official weights come strictly from source documents. Unspecified weights remain blank rather than invented.
          </p>
        </div>

        {criteria.length > 0 && (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Criterion</th>
                  <th className="px-4 py-2.5 text-right">Official Weight</th>
                  <th className="px-4 py-2.5">Source Excerpt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {criteria.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-2.5 font-medium text-slate-900">{c.description}</td>
                    <td className="px-4 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                      {c.officialWeight !== null ? `${c.officialWeight}` : 'Unspecified'}
                    </td>
                    <td className="px-4 py-2.5 text-xs italic text-slate-600">{c.sourceExcerpt || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={handleAddCriterion} className="grid gap-3 border-t border-slate-200 pt-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <input
              required
              value={newCritDesc}
              onChange={(e) => setNewCritDesc(e.target.value)}
              placeholder="Add criterion description..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <input
              type="number"
              min="0"
              step="any"
              value={newCritWeight}
              onChange={(e) => setNewCritWeight(e.target.value)}
              placeholder="Official wt (opt)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs tabular-nums"
            />
          </div>
          <div className="md:col-span-3">
            <input
              value={newCritExcerpt}
              onChange={(e) => setNewCritExcerpt(e.target.value)}
              placeholder="Source excerpt (opt)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Criterion
            </button>
          </div>
        </form>
      </section>

      {summary && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">Advisory Summary</h2>
          <p className="text-sm leading-relaxed text-slate-700">{summary}</p>
          {blockers.length > 0 && (
            <div className="text-xs text-red-800">
              <p className="font-semibold">Potential Blockers Flagged</p>
              <ul className="mt-1 list-disc pl-4">{blockers.map((b, i) => <li key={i}>{b}</li>)}</ul>
            </div>
          )}
          {limitations.length > 0 && (
            <div className="text-xs text-slate-600">
              <p className="font-semibold">Evaluation Limitations</p>
              <ul className="mt-1 list-disc pl-4">{limitations.map((l, i) => <li key={i}>{l}</li>)}</ul>
            </div>
          )}
        </section>
      )}

      {/* Saved findings */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Criterion-Level Advisory Findings ({savedEvaluations.length})
        </h2>
        {savedEvaluations.length === 0 ? (
          <EmptyState
            title="No evaluations saved yet"
            description="Click Run Advisory Evaluation above once your proposal has saved sections and criteria."
          />
        ) : (
          savedEvaluations.map((ev) => (
            <div key={ev.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-semibold text-slate-900">{ev.criterion}</h3>
                <span className="text-xs text-slate-500">
                  {ev.officialWeight !== null ? `Official weight: ${ev.officialWeight}` : 'Official weight unspecified'} · Estimated Advisory Assessment
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-700">{ev.assessment}</p>
              <div className="grid gap-4 border-t border-slate-200 pt-3 text-xs md:grid-cols-3">
                <div>
                  <p className="font-semibold text-teal-800">Strengths</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
                    {ev.strengths.length > 0 ? ev.strengths.map((s, i) => <li key={i}>{s}</li>) : <li className="text-slate-400">None listed</li>}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-red-800">Gaps &amp; Missing Info</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
                    {[...ev.gaps, ...ev.missingInformation].length > 0
                      ? [...ev.gaps, ...ev.missingInformation].map((g, i) => <li key={i}>{g}</li>)
                      : <li className="text-slate-400">None listed</li>}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-navy-900">Recommendations</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-700">
                    {ev.improvementSuggestions.length > 0
                      ? ev.improvementSuggestions.map((r, i) => <li key={i}>{r}</li>)
                      : <li className="text-slate-400">None listed</li>}
                  </ul>
                </div>
              </div>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
