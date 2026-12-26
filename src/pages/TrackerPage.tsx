import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  NoticeBanner,
  PageHeader,
  formatDateTime,
  formatLabel,
  isOverdue,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { useRouter } from '../lib/router';
import type { Task, TaskStatus } from '../types/domain';

const TASK_STATUSES: TaskStatus[] = ['TO_DO', 'IN_PROGRESS', 'UNDER_REVIEW', 'COMPLETED'];

export function TrackerPage() {
  const { search } = useRouter();
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const { state, selectedOpportunity, createTask, updateTask, deleteTask } = useAppData();

  const [statusFilter, setStatusFilter] = useState(params.get('filter') || 'ALL');
  const [oppScope, setOppScope] = useState<'ALL' | 'SELECTED'>('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const [form, setForm] = useState({
    opportunityId: selectedOpportunity?.id || state.opportunities[0]?.id || '',
    title: '',
    description: '',
    assignedOwner: '',
    deadline: '',
    deadlineTimezone: '',
  });

  const filtered = useMemo(() => {
    return state.tasks.filter((t) => {
      if (oppScope === 'SELECTED' && selectedOpportunity && t.opportunityId !== selectedOpportunity.id) return false;
      if (statusFilter === 'overdue') return isOverdue(t.deadline, t.status === 'COMPLETED');
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      return true;
    });
  }, [oppScope, selectedOpportunity, state.tasks, statusFilter]);

  const overdueCount = state.tasks.filter((t) => isOverdue(t.deadline, t.status === 'COMPLETED')).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const res = createTask({
      opportunityId: form.opportunityId || selectedOpportunity?.id || '',
      title: form.title,
      description: form.description,
      assignedOwner: form.assignedOwner,
      deadline: form.deadline || null,
      deadlineTimezone: form.deadlineTimezone || null,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Could not create task.' });
      return;
    }
    setForm({
      opportunityId: selectedOpportunity?.id || state.opportunities[0]?.id || '',
      title: '',
      description: '',
      assignedOwner: '',
      deadline: '',
      deadlineTimezone: '',
    });
    setShowCreate(false);
    setFeedback({ tone: 'success', message: 'Task created and saved.' });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = updateTask(editing.id, {
      title: editing.title,
      description: editing.description,
      assignedOwner: editing.assignedOwner,
      deadline: editing.deadline,
      deadlineTimezone: editing.deadlineTimezone,
      status: editing.status,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Failed to update task.' });
      return;
    }
    setEditing(null);
    setFeedback({ tone: 'success', message: 'Task updated.' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Task & Deadline Tracker"
        description="Coordinate proposal actions and deadlines across opportunities. Reminders are displayed in-app only (email/SMS notifications are not configured)."
        actions={
          <button
            type="button"
            onClick={() => {
              setForm((f) => ({ ...f, opportunityId: selectedOpportunity?.id || state.opportunities[0]?.id || '' }));
              setShowCreate((v) => !v);
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            <Plus className="h-4 w-4" />
            Add Task
          </button>
        }
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {overdueCount > 0 && (
        <NoticeBanner tone="warning" title={`${overdueCount} Overdue Task(s)`}>
          Review overdue deadlines in-app below. No external email or SMS reminders are sent.
        </NoticeBanner>
      )}

      {showCreate && (
        <form onSubmit={handleCreate} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">New Task</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Opportunity *</label>
              <select
                required
                value={form.opportunityId}
                onChange={(e) => setForm({ ...form, opportunityId: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {state.opportunities.map((o) => (
                  <option key={o.id} value={o.id}>{o.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Assigned Owner</label>
              <input
                value={form.assignedOwner}
                onChange={(e) => setForm({ ...form, assignedOwner: e.target.value })}
                placeholder="e.g. Farhana Rahman"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Task Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Deadline</label>
              <input
                type="datetime-local"
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Timezone (optional)</label>
              <input
                value={form.deadlineTimezone}
                onChange={(e) => setForm({ ...form, deadlineTimezone: e.target.value })}
                placeholder="Leave blank if unspecified"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Description</label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
              Save Task
            </button>
          </div>
        </form>
      )}

      {editing && (
        <form onSubmit={handleUpdate} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">Edit Task</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Title *</label>
              <input
                required
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Owner</label>
              <input
                value={editing.assignedOwner}
                onChange={(e) => setEditing({ ...editing, assignedOwner: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Status</label>
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value as TaskStatus })}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {TASK_STATUSES.map((s) => <option key={s} value={s}>{formatLabel(s)}</option>)}
              </select>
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

      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-lg bg-slate-100 p-1">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'TO_DO', label: 'To Do' },
            { id: 'IN_PROGRESS', label: 'In Progress' },
            { id: 'UNDER_REVIEW', label: 'Under Review' },
            { id: 'COMPLETED', label: 'Completed' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                statusFilter === tab.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <select
          value={oppScope}
          onChange={(e) => setOppScope(e.target.value as 'ALL' | 'SELECTED')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
        >
          <option value="ALL">All Opportunities</option>
          <option value="SELECTED">Selected Opportunity Only</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No tasks match this filter"
          description="Create a task or switch filters to view all deadlines."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Opportunity</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Deadline</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.map((task) => {
                const opp = state.opportunities.find((o) => o.id === task.opportunityId);
                const overdue = isOverdue(task.deadline, task.status === 'COMPLETED');
                return (
                  <tr key={task.id} className="hover:bg-slate-50">
                    <td className="max-w-[280px] px-4 py-3.5">
                      <p className="font-medium text-slate-900">{task.title}</p>
                      {task.description && <p className="mt-0.5 text-xs text-slate-500">{task.description}</p>}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{opp?.title ?? '—'}</td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">{task.assignedOwner}</td>
                    <td className={`px-4 py-3.5 font-mono text-xs tabular-nums ${overdue ? 'font-semibold text-red-700' : 'text-slate-600'}`}>
                      {formatDateTime(task.deadline, task.deadlineTimezone)}
                      {overdue && <span className="block">Overdue</span>}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        value={task.status}
                        onChange={(e) => updateTask(task.id, { status: e.target.value as TaskStatus })}
                        className={`rounded border border-slate-300 bg-white px-2 py-1 text-xs ${statusTextColor(task.status)}`}
                        aria-label={`Status for ${task.title}`}
                      >
                        {TASK_STATUSES.map((s) => <option key={s} value={s}>{formatLabel(s)}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-2">
                      {task.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => updateTask(task.id, { status: 'COMPLETED' })}
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          Complete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setEditing({ ...task })}
                        className="text-xs font-medium text-slate-700 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(task)}
                        className="text-xs font-medium text-red-700 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Task?"
        description={`Remove "${deleteTarget?.title}" permanently?`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTask(deleteTarget.id);
            setFeedback({ tone: 'success', message: 'Task deleted.' });
          }
          setDeleteTarget(null);
        }}
      />
    </div>
  );
}
