import React, { useState } from 'react';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { ConfirmDialog, NoticeBanner, PageHeader } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import type { BidPilotState, DemoRole } from '../types/domain';

export function SettingsPage() {
  const {
    state,
    activeOrganization,
    setActiveRole,
    updateOrganization,
    exportData,
    importDataJson,
    applyImportedState,
    resetDemoData,
  } = useAppData();

  const [orgName, setOrgName] = useState(activeOrganization.name);
  const [orgType, setOrgType] = useState(activeOrganization.type);
  const [orgLocation, setOrgLocation] = useState(activeOrganization.location);
  const [orgMission, setOrgMission] = useState(activeOrganization.profile.mission);
  const [orgExperience, setOrgExperience] = useState(activeOrganization.profile.organizationalExperience);
  const [orgStaff, setOrgStaff] = useState(activeOrganization.profile.staffInformation);

  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'warning'; message: string } | null>(null);
  const [pendingImport, setPendingImport] = useState<BidPilotState | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveOrg = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateOrganization({
      name: orgName,
      type: orgType,
      location: orgLocation,
      profile: {
        ...activeOrganization.profile,
        mission: orgMission,
        organizationalExperience: orgExperience,
        staffInformation: orgStaff,
      },
    });
    setFeedback(
      res.ok
        ? { tone: 'success', message: 'Organization profile saved. Note: profile statements are still treated as unverified unless backed by APPROVED evidence.' }
        : { tone: 'error', message: res.error || 'Could not update organization profile.' },
    );
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const validated = importDataJson(text);
      if (!validated.ok) {
        setFeedback({ tone: 'error', message: `Import rejected — existing data preserved. ${validated.error}` });
        return;
      }
      setPendingImport(validated.state);
    } catch {
      setFeedback({ tone: 'error', message: 'Could not read the selected JSON file. Existing records were preserved.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings & Data Management"
        description="Manage your organization profile, demonstration role label, and browser-local data import/export."
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {/* Organization profile */}
      <form onSubmit={handleSaveOrg} className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">Organization Profile</h2>
          <p className="text-xs text-slate-600">
            Used as context for eligibility and proposal workflows. Facts entered here are NOT treated as verified unless backed by APPROVED evidence in the Knowledge Library.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Organization Name *</label>
            <input required value={orgName} onChange={(e) => setOrgName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Type</label>
            <input value={orgType} onChange={(e) => setOrgType(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Location</label>
            <input value={orgLocation} onChange={(e) => setOrgLocation(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Mission</label>
            <textarea rows={2} value={orgMission} onChange={(e) => setOrgMission(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Organizational Experience</label>
            <textarea rows={2} value={orgExperience} onChange={(e) => setOrgExperience(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Staff Information</label>
            <textarea rows={2} value={orgStaff} onChange={(e) => setOrgStaff(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="flex justify-end">
          <button type="submit" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
            Save Profile
          </button>
        </div>
      </form>

      {/* Demo role switcher */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-slate-900">Demonstration Role (Non-Security Mode)</h2>
        <p className="text-xs leading-relaxed text-slate-600">
          Production authentication and server-side authorization are not configured in this standalone demo. Switching roles updates the audit actor label and demo view context only.
        </p>
        <div className="inline-flex rounded-lg bg-slate-100 p-1">
          {(['Demo User', 'Demo Admin'] as DemoRole[]).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => {
                setActiveRole(role);
                setFeedback({ tone: 'success', message: `Demonstration role switched to ${role}.` });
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

      {/* Persistence & data management */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">Browser-Local Persistence &amp; Backup</h2>
        <p className="text-xs leading-relaxed text-slate-600">
          Records are stored in this browser under versioned key <code className="font-mono text-slate-800">bidpilot_ai_state_v1</code>. Data does not synchronize across devices, browsers, or users. Export JSON regularly to keep backups.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={exportData}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export JSON
          </button>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50">
            <Upload className="h-4 w-4" />
            Import JSON
            <input type="file" accept=".json,application/json" onChange={handleImportFile} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(pendingImport)}
        title="Replace Workspace With Imported JSON?"
        description={
          pendingImport
            ? `Validated JSON contains ${pendingImport.opportunities.length} opportunity record(s), ${pendingImport.requirements.length} requirement(s), and ${pendingImport.evidence.length} evidence record(s). Confirming will replace your current browser-local workspace.`
            : ''
        }
        confirmLabel="Replace Existing Data"
        destructive
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) {
            const res = applyImportedState(pendingImport);
            setFeedback(
              res.ok
                ? { tone: 'success', message: 'Imported validated JSON dataset successfully.' }
                : { tone: 'error', message: res.error || 'Import failed.' },
            );
          }
          setPendingImport(null);
        }}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset Demonstration Data?"
        description="This will restore the initial synthetic Northstar Community Services dataset and overwrite local changes in this browser."
        confirmLabel="Reset Demo Data"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
          setFeedback({ tone: 'success', message: 'Demonstration dataset restored.' });
        }}
      />
    </div>
  );
}
