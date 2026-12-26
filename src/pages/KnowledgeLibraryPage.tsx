import React, { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  NoticeBanner,
  PageHeader,
  formatLabel,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { isEvidenceExpired } from '../services/readiness';
import type { Evidence, EvidenceCategory, EvidenceVerificationStatus } from '../types/domain';

const CATEGORIES: EvidenceCategory[] = [
  'ORGANIZATION_PROFILE',
  'PREVIOUS_PROJECT',
  'EXPERIENCE',
  'STAFF_QUALIFICATION',
  'CERTIFICATION',
  'PARTNERSHIP',
  'FINANCIAL_INFORMATION',
  'POLICY',
  'ORGANIZATIONAL_CAPACITY',
  'OTHER',
];

const STATUSES: EvidenceVerificationStatus[] = ['DRAFT', 'APPROVED', 'REJECTED', 'EXPIRED'];

export function KnowledgeLibraryPage() {
  const { state, createEvidence, updateEvidence, setEvidenceStatus, deleteEvidence } = useAppData();

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Evidence | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Evidence | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const [form, setForm] = useState({
    title: '',
    category: 'CERTIFICATION' as EvidenceCategory,
    description: '',
    source: '',
    owner: '',
    expiryDate: '',
  });

  const filtered = useMemo(() => {
    return state.evidence.filter((ev) => {
      const q = query.trim().toLowerCase();
      if (q && !ev.title.toLowerCase().includes(q) && !ev.description.toLowerCase().includes(q)) return false;
      if (categoryFilter !== 'ALL' && ev.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && ev.verificationStatus !== statusFilter) return false;
      return true;
    });
  }, [categoryFilter, query, state.evidence, statusFilter]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createEvidence({
      title: form.title,
      category: form.category,
      description: form.description,
      source: form.source,
      owner: form.owner,
      expiryDate: form.expiryDate || null,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Could not create evidence.' });
      return;
    }
    setForm({ title: '', category: 'CERTIFICATION', description: '', source: '', owner: '', expiryDate: '' });
    setShowForm(false);
    setFeedback({ tone: 'success', message: 'Evidence created as DRAFT. Approve it after human verification to unlock AI support.' });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = updateEvidence(editing.id, {
      title: editing.title,
      category: editing.category,
      description: editing.description,
      source: editing.source,
      owner: editing.owner,
      expiryDate: editing.expiryDate || null,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Failed to update evidence.' });
      return;
    }
    setEditing(null);
    setFeedback({ tone: 'success', message: 'Evidence record updated.' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organizational Knowledge Library"
        description="Store reusable organizational facts, policies, certifications, and past project summaries. Only APPROVED, non-expired evidence can substantiate AI claims."
        actions={
          <button
            type="button"
            onClick={() => {
              setShowForm((v) => !v);
              setEditing(null);
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            <Plus className="h-4 w-4" />
            Add Evidence
          </button>
        }
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">New Evidence Record (Saved as Draft)</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as EvidenceCategory })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => <option key={c} value={c}>{formatLabel(c)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Source Reference</label>
              <input
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                placeholder="e.g. Compliance Folder Ref #12"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Owner</label>
                <input
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Expiry Date</label>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Description *</label>
              <textarea
                required
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
              Save as Draft
            </button>
          </div>
        </form>
      )}

      {editing && (
        <form onSubmit={handleUpdate} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">Edit Evidence Record</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Title *</label>
              <input
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Expiry Date</label>
              <input
                type="date"
                value={editing.expiryDate ?? ''}
                onChange={(e) => setEditing({ ...editing, expiryDate: e.target.value || null })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Description *</label>
              <textarea
                required
                rows={2}
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* Search & filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search evidence title or description..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{formatLabel(c)}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{formatLabel(s)}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No evidence records match"
          description="Add a new draft evidence record or adjust search filters."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((ev) => {
            const expired = isEvidenceExpired(ev);
            return (
              <div key={ev.id} className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-base font-semibold text-slate-900">{ev.title}</h3>
                    <span className={`shrink-0 text-xs ${expired ? 'font-semibold text-red-700' : statusTextColor(ev.verificationStatus)}`}>
                      {expired && ev.verificationStatus === 'APPROVED' ? 'Approved (Expired)' : formatLabel(ev.verificationStatus)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatLabel(ev.category)} · Owner: {ev.owner} · Source: {ev.source}
                  </p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-700">{ev.description}</p>
                  <p className="mt-3 font-mono text-xs text-slate-500 tabular-nums">
                    Expiry: {ev.expiryDate ?? 'No expiry set'}
                    {ev.verifiedAt ? ` · Verified ${new Date(ev.verifiedAt).toLocaleDateString()}` : ''}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                  {ev.verificationStatus !== 'APPROVED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEvidenceStatus(ev.id, 'APPROVED');
                        setFeedback({ tone: 'success', message: `Approved "${ev.title}". It is now eligible for verified AI workflows.` });
                      }}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-teal-800"
                    >
                      Approve
                    </button>
                  )}
                  {ev.verificationStatus !== 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => {
                        setEvidenceStatus(ev.id, 'REJECTED');
                        setFeedback({ tone: 'success', message: `Marked "${ev.title}" as rejected.` });
                      }}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditing({ ...ev })}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ev)}
                    className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Evidence Record?"
        description={`Delete "${deleteTarget?.title}"? Referenced records cannot be deleted to preserve traceability.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            const res = deleteEvidence(deleteTarget.id);
            setFeedback(res.ok ? { tone: 'success', message: 'Evidence record deleted.' } : { tone: 'error', message: res.error || 'Could not delete.' });
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
