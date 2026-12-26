import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import { ConfirmDialog, NoticeBanner, PageHeader, formatLabel } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';
import type { DemoRole } from '../types/domain';

export function AdminPage() {
  const { state, setActiveRole, exportData, resetDemoData, aiConfigured, aiModel } = useAppData();
  const [confirmReset, setConfirmReset] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Administration"
        description="Application summary, demonstration roles, recent activity, and browser-local data management."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportData}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo Data
            </button>
          </div>
        }
      />

      {feedback && (
        <NoticeBanner tone="success" onDismiss={() => setFeedback(null)}>
          {feedback}
        </NoticeBanner>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Opportunities</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{state.opportunities.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Requirements</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{state.requirements.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Evidence Records</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{state.evidence.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs text-slate-600">Audit Events</p>
          <p className="mt-1 font-mono text-2xl font-bold tabular-nums">{state.auditEvents.length}</p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-slate-900">Runtime Environment Disclosure</h2>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">Server-Side AI Integration</p>
            <p className="font-medium text-slate-900">
              {aiConfigured === null ? 'Checking...' : aiConfigured ? `Available (${aiModel ?? 'Gemini'})` : 'Unavailable — manual workflows active'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Persistence Layer</p>
            <p className="font-medium text-slate-900">Browser localStorage (bidpilot_ai_state_v1)</p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-slate-900">Demonstration Role Information</h2>
        <p className="text-xs leading-relaxed text-slate-600">
          These roles are demonstration labels only and do not provide authentication, access control, or production security.
        </p>
        <div className="inline-flex rounded-lg bg-slate-100 p-1">
          {(['Demo User', 'Demo Admin'] as DemoRole[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => {
                setActiveRole(role);
                setFeedback(`Active demonstration role set to ${role}.`);
              }}
              className={`rounded-md px-4 py-1.5 text-xs font-medium ${
                state.activeRole === role ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">Recent Audit Activity</h2>
          <Link to="/audit" className="text-xs font-semibold text-teal-700 hover:underline">
            View Full Audit Log
          </Link>
        </div>
        <div className="divide-y divide-slate-200">
          {state.auditEvents.slice(0, 8).map((evt) => (
            <div key={evt.id} className="px-5 py-3 text-xs">
              <p className="font-medium text-slate-900">{evt.description}</p>
              <p className="mt-0.5 text-slate-500">
                {evt.actor} · {formatLabel(evt.action)} · {new Date(evt.timestamp).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Demonstration Data?"
        description="Restore the initial synthetic Northstar Community Services dataset and overwrite local changes in this browser."
        confirmLabel="Reset Demo Data"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
          setFeedback('Workspace reset to synthetic demonstration dataset.');
        }}
      />
    </div>
  );
}
