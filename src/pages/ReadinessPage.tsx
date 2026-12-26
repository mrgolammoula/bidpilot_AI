import { AlertTriangle } from 'lucide-react';
import { EmptyState, PageHeader, formatLabel } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';

export function ReadinessPage() {
  const { state, selectedOpportunity, getReadiness } = useAppData();

  if (!selectedOpportunity) {
    return (
      <EmptyState
        title="No opportunity selected"
        description="Create or select an opportunity to calculate deterministic proposal readiness."
      />
    );
  }

  const report = getReadiness(selectedOpportunity.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Proposal Readiness Calculator"
        description={`Deterministic preparation completeness model for "${selectedOpportunity.title}". Calculated strictly in application code — never by AI.`}
      />

      {/* Headline score */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-xs font-semibold text-slate-500">Overall Readiness</p>
          <p className="mt-2 font-mono text-5xl font-bold tabular-nums text-navy-900">
            {report.overallScore !== null ? `${report.overallScore}%` : 'Not Calculated'}
          </p>
          <p className="mt-2 text-sm font-medium text-slate-700">{report.statusLabel}</p>
          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Measures preparation completeness only. It is not a win probability, certification, or guarantee of compliance.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <h2 className="font-display text-base font-semibold text-slate-900">Mandatory Submission Blockers ({report.blockers.length})</h2>
          <p className="mt-1 text-xs text-slate-600">
            Displayed independently from the weighted readiness percentage so high completion never hides unresolved mandatory items.
          </p>
          {report.blockers.length === 0 ? (
            <p className="mt-4 rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-medium text-teal-900">
              No unresolved mandatory blockers detected across confirmed requirements.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-200 rounded-lg border border-red-200 bg-red-50">
              {report.blockers.map((b) => (
                <li key={b.id} className="flex items-start gap-3 px-4 py-3 text-xs text-red-900">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{b.title}</p>
                    <p className="mt-0.5 opacity-90">{b.detail}</p>
                  </div>
                  <Link
                    to="/app/compliance?filter=unresolved_mandatory"
                    className="shrink-0 font-semibold underline"
                  >
                    Resolve
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Category breakdown */}
      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">Weighted Category Breakdown</h2>
        </div>
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3 text-right">Base Weight</th>
              <th className="px-5 py-3 text-right">Normalized</th>
              <th className="px-5 py-3 text-right">Completed / Applicable</th>
              <th className="px-5 py-3 text-right">Score</th>
              <th className="px-5 py-3">Progress / Notes</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {report.categories.map((cat) => (
              <tr key={cat.key}>
                <td className="px-5 py-3.5 font-medium text-slate-900">{cat.label}</td>
                <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700">{cat.weight}%</td>
                <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700">
                  {cat.normalizedWeight !== null ? `${Math.round(cat.normalizedWeight * 100)}%` : 'Excluded'}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-slate-700">
                  {cat.applicable ? `${cat.numerator} / ${cat.denominator}` : '0 / 0'}
                </td>
                <td className="px-5 py-3.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                  {cat.score !== null ? `${cat.score}%` : 'N/A'}
                </td>
                <td className="px-5 py-3.5 text-xs text-slate-600">
                  {cat.applicable ? (
                    <div className="h-2 w-full max-w-[180px] overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full bg-navy-900 transition-all"
                        style={{ width: `${Math.min(100, cat.score ?? 0)}%` }}
                      />
                    </div>
                  ) : (
                    <span>{cat.exclusionReason}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Recommended actions & gaps */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">Recommended Next Actions</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm text-slate-700">
            {report.recommendedActions.map((a, idx) => <li key={idx}>{a}</li>)}
          </ul>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs text-slate-700">
          <h2 className="font-display text-base font-semibold text-slate-900">Remaining Gaps</h2>
          <div>
            <p className="font-semibold text-slate-800">Requirements missing approved evidence ({report.missingEvidenceRequirementIds.length})</p>
            {report.missingEvidenceRequirementIds.length === 0 ? (
              <p className="text-slate-500">None.</p>
            ) : (
              <ul className="mt-1 space-y-0.5">
                {report.missingEvidenceRequirementIds.map((id) => {
                  const r = state.requirements.find((x) => x.id === id);
                  return <li key={id}>• {r ? `${r.description} (${formatLabel(r.category)})` : id}</li>;
                })}
              </ul>
            )}
          </div>
          <div>
            <p className="font-semibold text-slate-800">Incomplete proposal sections ({report.incompleteSectionNames.length})</p>
            <p className="text-slate-600">{report.incompleteSectionNames.join(', ') || 'None.'}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-800">Sections awaiting human approval ({report.pendingApprovalSectionNames.length})</p>
            <p className="text-slate-600">{report.pendingApprovalSectionNames.join(', ') || 'None.'}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
