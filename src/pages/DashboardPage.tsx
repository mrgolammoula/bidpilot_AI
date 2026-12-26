import { ArrowRight } from 'lucide-react';
import {
  PageHeader,
  formatDateTime,
  formatLabel,
  isOverdue,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';

export function DashboardPage() {
  const { state, getReadiness } = useAppData();

  const totalOpps = state.opportunities.length;
  const activeOpps = state.opportunities.filter((o) => o.status !== 'ARCHIVED' && o.status !== 'SUBMITTED_EXTERNALLY');
  const underReviewOpps = state.opportunities.filter((o) => o.status === 'UNDER_REVIEW');
  const confirmedReqs = state.requirements.filter((r) => r.reviewStatus === 'CONFIRMED');
  const unresolvedMandatory = confirmedReqs.filter((r) => {
    if (!r.mandatory) return false;
    const comp = state.complianceRecords.find((c) => c.requirementId === r.id);
    const status = comp?.status ?? 'NOT_REVIEWED';
    return status !== 'COMPLIANT' && status !== 'NOT_APPLICABLE';
  });
  const proposalsInProgress = state.proposals.filter((p) => p.status === 'DRAFT' || p.status === 'IN_REVIEW');
  const overdueTasks = state.tasks.filter((t) => isOverdue(t.deadline, t.status === 'COMPLETED'));
  const upcomingTasks = [...state.tasks]
    .filter((t) => t.status !== 'COMPLETED' && t.deadline)
    .sort((a, b) => new Date(a.deadline!).getTime() - new Date(b.deadline!).getTime())
    .slice(0, 5);

  const metrics = [
    { label: 'Total Opportunities', value: totalOpps, to: '/app/opportunities' },
    { label: 'Active Opportunities', value: activeOpps.length, to: '/app/opportunities?status=active' },
    { label: 'Under Review', value: underReviewOpps.length, to: '/app/opportunities?status=UNDER_REVIEW' },
    { label: 'Confirmed Requirements', value: confirmedReqs.length, to: '/app/compliance' },
    { label: 'Unresolved Mandatory', value: unresolvedMandatory.length, to: '/app/compliance?filter=unresolved_mandatory', warn: unresolvedMandatory.length > 0 },
    { label: 'Proposals In Progress', value: proposalsInProgress.length, to: '/app/proposals' },
    { label: 'Overdue Tasks', value: overdueTasks.length, to: '/app/tracker?filter=overdue', warn: overdueTasks.length > 0 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={`Central command center for ${state.organizations[0]?.name ?? 'your organization'}. All metrics are computed live from shared repository records.`}
        actions={
          <Link
            to="/app/opportunities?new=1"
            className="whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            Add Opportunity
          </Link>
        }
      />

      {/* Metric strip */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 xl:grid-cols-7">
        {metrics.map((m) => (
          <Link
            key={m.label}
            to={m.to}
            className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-navy-900"
          >
            <p className="text-xs font-medium text-slate-600">{m.label}</p>
            <p
              className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
                m.warn ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {m.value}
            </p>
            <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-navy-900">
              Open
              <ArrowRight className="h-3 w-3" />
            </p>
          </Link>
        ))}
      </div>

      {/* Readiness summaries */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">Opportunity Readiness Summaries</h2>
          <Link to="/app/readiness" className="text-xs font-semibold text-teal-700 hover:underline">
            View Calculation Breakdown
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Opportunity</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Deadline</th>
                <th className="px-5 py-3 text-right">Requirements</th>
                <th className="px-5 py-3 text-right">Blockers</th>
                <th className="px-5 py-3 text-right">Readiness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {state.opportunities.map((opp) => {
                const readiness = getReadiness(opp.id);
                const reqs = state.requirements.filter((r) => r.opportunityId === opp.id && r.reviewStatus === 'CONFIRMED').length;
                return (
                  <tr key={opp.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <Link to={`/app/opportunities?id=${opp.id}`} className="font-semibold text-navy-900 hover:underline">
                        {opp.title}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {opp.issuer} · {opp.type}
                      </p>
                    </td>
                    <td className={`px-5 py-3.5 text-xs ${statusTextColor(opp.status)}`}>{formatLabel(opp.status)}</td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{formatDateTime(opp.deadline, opp.deadlineTimezone)}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums text-slate-800">{reqs}</td>
                    <td className={`px-5 py-3.5 text-right font-mono text-xs tabular-nums ${readiness.blockers.length > 0 ? 'font-bold text-red-700' : 'text-teal-700'}`}>
                      {readiness.blockers.length}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                      {readiness.overallScore !== null ? `${readiness.overallScore}%` : 'N/C'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-column lower grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Upcoming &amp; Overdue Deadlines</h2>
            <Link to="/app/tracker" className="text-xs font-semibold text-teal-700 hover:underline">
              Open Tracker
            </Link>
          </div>
          <div className="divide-y divide-slate-200">
            {upcomingTasks.length === 0 ? (
              <p className="px-5 py-8 text-sm text-slate-500">No active tasks with deadlines.</p>
            ) : (
              upcomingTasks.map((task) => {
                const opp = state.opportunities.find((o) => o.id === task.opportunityId);
                const overdue = isOverdue(task.deadline, task.status === 'COMPLETED');
                return (
                  <div key={task.id} className="flex items-start justify-between gap-4 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{task.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {opp?.title ?? 'Unknown opportunity'} · {task.assignedOwner} · {formatLabel(task.status)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className={`font-mono text-xs tabular-nums ${overdue ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
                        {formatDateTime(task.deadline, task.deadlineTimezone)}
                      </p>
                      {overdue && <p className="text-xs font-semibold text-red-700">Overdue</p>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="font-display text-base font-semibold text-slate-900">Recent Activity</h2>
            <Link to="/audit" className="text-xs font-semibold text-teal-700 hover:underline">
              Full Audit Log
            </Link>
          </div>
          <div className="divide-y divide-slate-200">
            {state.auditEvents.slice(0, 6).map((evt) => (
              <div key={evt.id} className="px-5 py-3.5">
                <p className="text-sm text-slate-800">{evt.description}</p>
                <p className="mt-1 text-xs text-slate-500">
                  {evt.actor} · {formatLabel(evt.action)} · {new Date(evt.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
