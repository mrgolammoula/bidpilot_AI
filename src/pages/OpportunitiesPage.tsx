import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  NoticeBanner,
  PageHeader,
  formatCurrency,
  formatDateTime,
  formatLabel,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link, useRouter } from '../lib/router';
import type { Opportunity, OpportunityStatus, OpportunityType } from '../types/domain';

const TYPES: OpportunityType[] = ['Grant', 'Procurement RFP', 'Tender', 'Funding Call', 'Other'];
const STATUSES: OpportunityStatus[] = [
  'DRAFT',
  'ANALYZING',
  'IN_PROGRESS',
  'UNDER_REVIEW',
  'READY_FOR_APPROVAL',
  'SUBMITTED_EXTERNALLY',
  'ARCHIVED',
];

export function OpportunitiesPage() {
  const { search } = useRouter();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const {
    state,
    selectedOpportunity,
    setSelectedOpportunityId,
    createOpportunity,
    updateOpportunity,
    archiveOpportunity,
    deleteOpportunity,
    getReadiness,
  } = useAppData();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>(params.get('status') || 'ALL');
  const [showCreateForm, setShowCreateForm] = useState(params.get('new') === '1');
  const [editingOpp, setEditingOpp] = useState<Opportunity | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Opportunity | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Opportunity | null>(null);
  const [externalSubmitTarget, setExternalSubmitTarget] = useState<Opportunity | null>(null);

  const [form, setForm] = useState({
    title: '',
    type: 'Grant' as OpportunityType,
    issuer: '',
    description: '',
    deadline: '',
    deadlineTimezone: '',
    fundingAmount: '',
    currency: 'USD',
  });

  const filtered = useMemo(() => {
    return state.opportunities.filter((o) => {
      const q = query.trim().toLowerCase();
      if (q && !o.title.toLowerCase().includes(q) && !o.issuer.toLowerCase().includes(q)) return false;
      if (typeFilter !== 'ALL' && o.type !== typeFilter) return false;
      if (statusFilter === 'active') {
        if (o.status === 'ARCHIVED' || o.status === 'SUBMITTED_EXTERNALLY') return false;
      } else if (statusFilter !== 'ALL' && o.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [query, state.opportunities, statusFilter, typeFilter]);

  const activeOpp =
    (params.get('id') && state.opportunities.find((o) => o.id === params.get('id'))) || selectedOpportunity;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const amountNum = form.fundingAmount.trim() ? Number(form.fundingAmount) : null;
    if (form.fundingAmount.trim() && (amountNum === null || Number.isNaN(amountNum) || amountNum < 0)) {
      setFeedback({ tone: 'error', message: 'Funding amount must be a valid non-negative number.' });
      return;
    }
    const res = createOpportunity({
      title: form.title,
      type: form.type,
      issuer: form.issuer,
      description: form.description,
      deadline: form.deadline || null,
      deadlineTimezone: form.deadlineTimezone || null,
      fundingAmount: amountNum,
      currency: form.currency || null,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Could not create opportunity.' });
      return;
    }
    setForm({ title: '', type: 'Grant', issuer: '', description: '', deadline: '', deadlineTimezone: '', fundingAmount: '', currency: 'USD' });
    setShowCreateForm(false);
    setFeedback({ tone: 'success', message: `Created opportunity "${res.data?.title}". It is now active across all modules.` });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOpp) return;
    setFeedback(null);
    const res = updateOpportunity(editingOpp.id, {
      title: editingOpp.title,
      issuer: editingOpp.issuer,
      type: editingOpp.type,
      description: editingOpp.description,
      deadline: editingOpp.deadline,
      deadlineTimezone: editingOpp.deadlineTimezone,
      fundingAmount: editingOpp.fundingAmount,
      currency: editingOpp.currency,
      status: editingOpp.status === 'SUBMITTED_EXTERNALLY' ? undefined : editingOpp.status,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Could not update opportunity.' });
      return;
    }
    setEditingOpp(null);
    setFeedback({ tone: 'success', message: 'Opportunity updated successfully.' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Opportunities"
        description="Manage grants, procurement RFPs, and tenders. Every analyzer, compliance, proposal, readiness, and task record connects to an opportunity here."
        actions={
          <button
            type="button"
            onClick={() => {
              setShowCreateForm((v) => !v);
              setEditingOpp(null);
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            <Plus className="h-4 w-4" />
            Add Opportunity
          </button>
        }
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {/* Create form */}
      {showCreateForm && (
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">New Opportunity</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="new-opp-title" className="block text-xs font-semibold text-slate-700">Title *</label>
              <input
                id="new-opp-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Regional Climate Literacy Grant"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-opp-issuer" className="block text-xs font-semibold text-slate-700">Issuer *</label>
              <input
                id="new-opp-issuer"
                required
                value={form.issuer}
                onChange={(e) => setForm({ ...form, issuer: e.target.value })}
                placeholder="e.g. Civic Development Foundation"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-opp-type" className="block text-xs font-semibold text-slate-700">Type *</label>
              <select
                id="new-opp-type"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value as OpportunityType })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="new-opp-amount" className="block text-xs font-semibold text-slate-700">Funding Amount</label>
                <input
                  id="new-opp-amount"
                  type="number"
                  min="0"
                  step="any"
                  value={form.fundingAmount}
                  onChange={(e) => setForm({ ...form, fundingAmount: e.target.value })}
                  placeholder="Optional"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="new-opp-currency" className="block text-xs font-semibold text-slate-700">Currency</label>
                <input
                  id="new-opp-currency"
                  maxLength={6}
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  placeholder="USD"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="new-opp-deadline" className="block text-xs font-semibold text-slate-700">Deadline</label>
              <input
                id="new-opp-deadline"
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-opp-tz" className="block text-xs font-semibold text-slate-700">Deadline Timezone (leave blank if unspecified)</label>
              <input
                id="new-opp-tz"
                value={form.deadlineTimezone}
                onChange={(e) => setForm({ ...form, deadlineTimezone: e.target.value })}
                placeholder="e.g. UTC, EST, BST"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="new-opp-desc" className="block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                id="new-opp-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Scope, goals, and key notes."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
            >
              Create Opportunity
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or issuer..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
            aria-label="Search opportunities"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          aria-label="Filter by type"
        >
          <option value="ALL">All Types</option>
          {TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          aria-label="Filter by status"
        >
          <option value="ALL">All Statuses</option>
          <option value="active">Active Only</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{formatLabel(s)}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No opportunities match your filters"
          description="Try clearing search criteria or add a new funding/RFP opportunity to start the workflow."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setTypeFilter('ALL');
                setStatusFilter('ALL');
                setShowCreateForm(true);
              }}
              className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
            >
              Add Opportunity
            </button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Opportunity</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Reqs</th>
                <th className="px-4 py-3">Eligibility</th>
                <th className="px-4 py-3">Compliance</th>
                <th className="px-4 py-3">Proposal</th>
                <th className="px-4 py-3 text-right">Readiness</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((opp) => {
                const reqs = state.requirements.filter((r) => r.opportunityId === opp.id && r.reviewStatus === 'CONFIRMED');
                const eligReqs = reqs.filter((r) => r.category === 'ELIGIBILITY');
                const eligPass = state.eligibilityAssessments.filter((a) => a.opportunityId === opp.id && a.result === 'PASS').length;
                const compDone = state.complianceRecords.filter((c) => c.opportunityId === opp.id && c.status === 'COMPLIANT').length;
                const prop = state.proposals.find((p) => p.opportunityId === opp.id && p.status !== 'ARCHIVED');
                const readiness = getReadiness(opp.id);
                const isSelected = activeOpp?.id === opp.id;

                return (
                  <tr
                    key={opp.id}
                    onClick={() => setSelectedOpportunityId(opp.id)}
                    className={`cursor-pointer transition-colors ${isSelected ? 'bg-slate-50' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-navy-900">{opp.title}</p>
                      <p className="text-xs text-slate-500">{opp.issuer}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{opp.type}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-600">{formatDateTime(opp.deadline, opp.deadlineTimezone)}</td>
                    <td className={`px-4 py-3.5 text-xs ${statusTextColor(opp.status)}`}>{formatLabel(opp.status)}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">{reqs.length}</td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-700">
                      {eligPass}/{eligReqs.length} pass
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs tabular-nums text-slate-700">
                      {compDone}/{reqs.length} compliant
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{prop ? formatLabel(prop.status) : 'None'}</td>
                    <td className="px-4 py-3.5 text-right font-mono text-sm font-bold tabular-nums text-slate-900">
                      {readiness.overallScore !== null ? `${readiness.overallScore}%` : 'N/C'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Active opportunity detail panel */}
      {activeOpp && (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">Selected Opportunity Workspace</p>
              <h2 className="mt-1 font-display text-xl font-bold text-slate-900">{activeOpp.title}</h2>
              <p className="mt-1 text-xs text-slate-600">
                {activeOpp.issuer} · {activeOpp.type} · {formatCurrency(activeOpp.fundingAmount, activeOpp.currency)} · {formatDateTime(activeOpp.deadline, activeOpp.deadlineTimezone)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setEditingOpp({ ...activeOpp })}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
              {activeOpp.status !== 'SUBMITTED_EXTERNALLY' && activeOpp.status !== 'ARCHIVED' && (
                <button
                  type="button"
                  onClick={() => setExternalSubmitTarget(activeOpp)}
                  className="rounded-lg border border-teal-700 bg-white px-3 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-50"
                >
                  Mark Submitted Externally
                </button>
              )}
              {activeOpp.status !== 'ARCHIVED' && (
                <button
                  type="button"
                  onClick={() => setArchiveTarget(activeOpp)}
                  className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-50"
                >
                  Archive
                </button>
              )}
              <button
                type="button"
                onClick={() => setDeleteTarget(activeOpp)}
                className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>

          {editingOpp && editingOpp.id === activeOpp.id ? (
            <form onSubmit={handleUpdate} className="mt-5 grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Title *</label>
                <input
                  required
                  value={editingOpp.title}
                  onChange={(e) => setEditingOpp({ ...editingOpp, title: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Issuer *</label>
                <input
                  required
                  value={editingOpp.issuer}
                  onChange={(e) => setEditingOpp({ ...editingOpp, issuer: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Type</label>
                <select
                  value={editingOpp.type}
                  onChange={(e) => setEditingOpp({ ...editingOpp, type: e.target.value as OpportunityType })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Workflow Status</label>
                <select
                  value={editingOpp.status}
                  onChange={(e) => setEditingOpp({ ...editingOpp, status: e.target.value as OpportunityStatus })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {STATUSES.filter((s) => s !== 'SUBMITTED_EXTERNALLY').map((s) => (
                    <option key={s} value={s}>{formatLabel(s)}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Description</label>
                <textarea
                  rows={3}
                  value={editingOpp.description}
                  onChange={(e) => setEditingOpp({ ...editingOpp, description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 md:col-span-2">
                <button
                  type="button"
                  onClick={() => setEditingOpp(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
                >
                  Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-5 space-y-5">
              <p className="text-sm leading-relaxed text-slate-700">
                {activeOpp.description || 'No description provided yet.'}
              </p>
              <div className="flex flex-wrap gap-2.5 border-t border-slate-200 pt-4">
                <Link to="/app/analyzer" className="rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-navy-800">
                  Analyze Source Document
                </Link>
                <Link to="/app/eligibility" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50">
                  Check Eligibility
                </Link>
                <Link to="/app/compliance" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50">
                  Compliance Matrix
                </Link>
                <Link to="/app/proposals" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50">
                  Open Proposal
                </Link>
                <Link to="/app/readiness" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50">
                  Readiness Report
                </Link>
                <Link to="/app/traceability" className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50">
                  Requirement Traceability
                </Link>
              </div>
            </div>
          )}
        </section>
      )}

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        title="Archive Opportunity?"
        description={`Archive "${archiveTarget?.title}"? All linked source documents, requirements, compliance records, proposals, and tasks will be preserved.`}
        confirmLabel="Archive Opportunity"
        onCancel={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) {
            const res = archiveOpportunity(archiveTarget.id);
            setFeedback(res.ok ? { tone: 'success', message: 'Opportunity archived.' } : { tone: 'error', message: res.error || 'Archive failed.' });
          }
          setArchiveTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(externalSubmitTarget)}
        title="Confirm External Submission"
        description={`BidPilot AI does not submit applications automatically. Only confirm this status if you have already submitted "${externalSubmitTarget?.title}" directly on the issuer's portal or required channel.`}
        confirmLabel="Yes, Submitted Externally"
        onCancel={() => setExternalSubmitTarget(null)}
        onConfirm={() => {
          if (externalSubmitTarget) {
            const res = updateOpportunity(externalSubmitTarget.id, { status: 'SUBMITTED_EXTERNALLY' }, true);
            setFeedback(
              res.ok
                ? { tone: 'success', message: 'Marked as Submitted Externally following your confirmation.' }
                : { tone: 'error', message: res.error || 'Update failed.' },
            );
          }
          setExternalSubmitTarget(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Opportunity?"
        description={`Permanently delete "${deleteTarget?.title}"? Opportunities with linked documents, requirements, proposals, or tasks cannot be deleted and should be archived instead.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const res = deleteOpportunity(deleteTarget.id);
            setFeedback(res.ok ? { tone: 'success', message: 'Empty opportunity deleted.' } : { tone: 'error', message: res.error || 'Delete prevented.' });
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
