import { Download } from 'lucide-react';
import { PageHeader, formatCurrency, formatLabel, statusTextColor } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';

export function ReportsPage() {
  const { state, getReadiness, exportData } = useAppData();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Portfolio Summary"
        description="Consolidated opportunity preparation overview derived directly from shared BidPilot AI repository records."
        actions={
          <button
            type="button"
            onClick={exportData}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            <Download className="h-4 w-4" />
            Export JSON Report
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Opportunities</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{state.opportunities.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Source Doc Versions</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{state.sourceDocuments.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Approved Evidence</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">
            {state.evidence.filter((e) => e.verificationStatus === 'APPROVED').length}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Audit Events</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{state.auditEvents.length}</p>
        </div>
      </div>

      <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">Opportunity Status &amp; Readiness Matrix</h2>
        </div>
        <table className="w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-5 py-3">Opportunity</th>
              <th className="px-5 py-3">Funding</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Confirmed Reqs</th>
              <th className="px-5 py-3 text-right">Mandatory Blockers</th>
              <th className="px-5 py-3 text-right">Open Tasks</th>
              <th className="px-5 py-3 text-right">Readiness</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {state.opportunities.map((opp) => {
              const r = getReadiness(opp.id);
              const reqCount = state.requirements.filter((x) => x.opportunityId === opp.id && x.reviewStatus === 'CONFIRMED').length;
              const openTasks = state.tasks.filter((t) => t.opportunityId === opp.id && t.status !== 'COMPLETED').length;
              return (
                <tr key={opp.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3.5">
                    <Link to={`/app/opportunities?id=${opp.id}`} className="font-semibold text-navy-900 hover:underline">
                      {opp.title}
                    </Link>
                    <p className="text-xs text-slate-500">{opp.issuer}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-slate-700">
                    {formatCurrency(opp.fundingAmount, opp.currency)}
                  </td>
                  <td className={`px-5 py-3.5 text-xs ${statusTextColor(opp.status)}`}>{formatLabel(opp.status)}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">{reqCount}</td>
                  <td className={`px-5 py-3.5 text-right font-mono text-xs tabular-nums ${r.blockers.length > 0 ? 'font-bold text-red-700' : 'text-teal-700'}`}>
                    {r.blockers.length}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums">{openTasks}</td>
                  <td className="px-5 py-3.5 text-right font-mono text-sm font-bold tabular-nums">
                    {r.overallScore !== null ? `${r.overallScore}%` : 'N/C'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
