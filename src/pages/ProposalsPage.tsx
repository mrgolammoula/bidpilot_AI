import { useEffect, useState } from 'react';
import { History, Loader2, Plus, Save, Sparkles } from 'lucide-react';
import {
  ConfirmDialog,
  EmptyState,
  NoticeBanner,
  PageHeader,
  formatLabel,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { generateProposalSectionWithAi } from '../services/aiService';
import { STANDARD_PROPOSAL_SECTIONS, type SectionClaim, type SectionReviewStatus } from '../types/domain';

export function ProposalsPage() {
  const {
    state,
    activeOrganization,
    selectedOpportunity,
    getValidEvidenceForOrg,
    createProposal,
    ensureProposalSection,
    saveProposalSection,
    createProposalVersion,
    restoreProposalVersion,
  } = useAppData();

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [linkedReqIds, setLinkedReqIds] = useState<string[]>([]);
  const [linkedEvIds, setLinkedEvIds] = useState<string[]>([]);
  const [claims, setClaims] = useState<SectionClaim[]>([]);
  const [missingInfo, setMissingInfo] = useState<string[]>([]);
  const [reviewStatus, setReviewStatus] = useState<SectionReviewStatus>('DRAFT');
  const [instructions, setInstructions] = useState('');
  const [generating, setGenerating] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [showVersions, setShowVersions] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'warning'; message: string } | null>(null);

  const proposal = selectedOpportunity
    ? state.proposals.find((p) => p.opportunityId === selectedOpportunity.id && p.status !== 'ARCHIVED') ?? null
    : null;
  const sections = proposal ? state.proposalSections.filter((s) => s.proposalId === proposal.id) : [];
  const activeSection = sections.find((s) => s.id === selectedSectionId) ?? sections[0] ?? null;

  useEffect(() => {
    if (activeSection) {
      setSelectedSectionId(activeSection.id);
      setContent(activeSection.content);
      setLinkedReqIds(activeSection.requirementIds);
      setLinkedEvIds(activeSection.evidenceIds);
      setClaims(activeSection.claims);
      setMissingInfo(activeSection.missingInformation);
      setReviewStatus(activeSection.reviewStatus);
    }
  }, [activeSection?.id, activeSection?.updatedAt]);

  if (!selectedOpportunity) {
    return (
      <EmptyState
        title="No opportunity selected"
        description="Select or create an opportunity to build a grounded proposal."
      />
    );
  }

  const confirmedReqs = state.requirements.filter(
    (r) => r.opportunityId === selectedOpportunity.id && r.reviewStatus === 'CONFIRMED',
  );
  const validEvidence = getValidEvidenceForOrg(selectedOpportunity.organizationId);
  const versions = proposal ? state.proposalVersions.filter((v) => v.proposalId === proposal.id) : [];

  if (!proposal) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="AI Proposal Generator"
          description={`Create a structured proposal workspace for "${selectedOpportunity.title}".`}
        />
        <EmptyState
          title="No proposal created yet"
          description="Initialize a proposal with core starter sections or all 14 standard grant/RFP sections."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const res = createProposal(selectedOpportunity.id, `${selectedOpportunity.title} Proposal`, false);
                  if (res.ok) setFeedback({ tone: 'success', message: 'Proposal created with 5 core sections.' });
                }}
                className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
              >
                Create Starter Proposal (5 Sections)
              </button>
              <button
                type="button"
                onClick={() => {
                  const res = createProposal(selectedOpportunity.id, `${selectedOpportunity.title} Proposal`, true);
                  if (res.ok) setFeedback({ tone: 'success', message: 'Proposal created with all 14 standard sections.' });
                }}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Create Full Proposal (14 Sections)
              </button>
            </div>
          }
        />
      </div>
    );
  }

  const runGeneration = async () => {
    if (!activeSection) return;
    setFeedback(null);
    setGenerating(true);
    try {
      const selectedReqs = confirmedReqs.filter((r) => linkedReqIds.includes(r.id));
      const selectedEv = validEvidence.filter((e) => linkedEvIds.includes(e.id));
      const res = await generateProposalSectionWithAi({
        opportunity: selectedOpportunity,
        organization: activeOrganization,
        sectionName: activeSection.name,
        requirements: selectedReqs,
        approvedEvidence: selectedEv,
        instructions,
      });
      setContent(res.content);
      setClaims(res.claims);
      setMissingInfo(res.missingInformation);
      // AI never approves its own content
      setReviewStatus('NEEDS_REVIEW');
      setFeedback({
        tone: 'success',
        message: 'Draft generated and set to NEEDS REVIEW. Review claims, [INFORMATION REQUIRED] markers, and click Save Section to persist.',
      });
    } catch (err) {
      setFeedback({
        tone: 'warning',
        message: `${err instanceof Error ? err.message : 'Proposal generation failed.'} Existing saved content was preserved; you can edit this section manually.`,
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleGenerateClick = () => {
    if (content.trim().length > 0) {
      setConfirmRegen(true);
    } else {
      runGeneration();
    }
  };

  const handleSave = (overrideStatus?: SectionReviewStatus) => {
    if (!activeSection) return;
    const statusToSave = overrideStatus ?? reviewStatus;
    const res = saveProposalSection({
      sectionId: activeSection.id,
      content,
      evidenceIds: linkedEvIds.filter((id) => validEvidence.some((e) => e.id === id)),
      requirementIds: linkedReqIds,
      claims,
      missingInformation: missingInfo,
      reviewStatus: statusToSave,
      createVersionSnapshot: statusToSave === 'APPROVED',
      changeDescription: statusToSave === 'APPROVED' ? `Approved section "${activeSection.name}".` : `Saved "${activeSection.name}".`,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Could not save section.' });
      return;
    }
    setReviewStatus(statusToSave);
    setFeedback({
      tone: 'success',
      message:
        statusToSave === 'APPROVED'
          ? `"${activeSection.name}" approved by human reviewer and snapshotted in version history.`
          : `Saved "${activeSection.name}" (${formatLabel(statusToSave)}).`,
    });
  };

  const missingSectionNames = STANDARD_PROPOSAL_SECTIONS.filter(
    (name) => !sections.some((s) => s.name === name),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Proposals"
        description={`${proposal.title} · Version v${proposal.currentVersion} · All generated drafts begin in Draft / Needs Review and require human approval.`}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowVersions((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <History className="h-3.5 w-3.5" />
              Version History ({versions.length})
            </button>
            <button
              type="button"
              onClick={() => {
                createProposalVersion(proposal.id, `Manual snapshot of v${proposal.currentVersion}`);
                setFeedback({ tone: 'success', message: 'Saved new version snapshot.' });
              }}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Snapshot Version
            </button>
          </div>
        }
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {showVersions && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">Proposal Version History</h2>
          {versions.length === 0 ? (
            <p className="text-xs text-slate-500">No snapshots recorded yet. Approving a section or clicking Snapshot Version creates one.</p>
          ) : (
            <div className="divide-y divide-slate-200">
              {versions.map((ver) => (
                <div key={ver.id} className="flex items-center justify-between gap-4 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">v{ver.versionNumber} — {ver.changeDescription}</p>
                    <p className="text-slate-500">
                      {ver.createdBy} · {new Date(ver.createdAt).toLocaleString()} · {ver.sectionsSnapshot.length} section(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      restoreProposalVersion(proposal.id, ver.id);
                      setFeedback({ tone: 'success', message: `Restored content from v${ver.versionNumber}. Restored sections require human re-approval.` });
                    }}
                    className="whitespace-nowrap rounded border border-slate-300 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Section navigation */}
        <aside className="rounded-xl border border-slate-200 bg-white p-4 lg:col-span-3 space-y-3">
          <p className="px-2 text-xs font-semibold text-slate-500">Sections ({sections.length})</p>
          <div className="space-y-1">
            {sections.map((sec) => {
              const active = activeSection?.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedSectionId(sec.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    active ? 'bg-navy-900 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate font-medium">{sec.name}</span>
                  <span className={`ml-2 shrink-0 ${active ? 'text-slate-200' : statusTextColor(sec.reviewStatus)}`}>
                    {sec.content.trim() ? formatLabel(sec.reviewStatus).split(' ')[0] : 'Empty'}
                  </span>
                </button>
              );
            })}
          </div>
          {missingSectionNames.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <label htmlFor="add-section-select" className="block px-1 text-xs font-semibold text-slate-500">
                Add Standard Section
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <select
                  id="add-section-select"
                  defaultValue=""
                  onChange={(e) => {
                    if (!e.target.value) return;
                    const res = ensureProposalSection(proposal.id, e.target.value);
                    if (res.ok && res.data) setSelectedSectionId(res.data.id);
                    e.target.value = '';
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs"
                >
                  <option value="">Choose section...</option>
                  {missingSectionNames.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
                <Plus className="h-4 w-4 shrink-0 self-center text-slate-400" />
              </div>
            </div>
          )}
        </aside>

        {/* Main editor */}
        <section className="space-y-5 lg:col-span-9">
          {activeSection ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
              <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">{activeSection.name}</h2>
                  <p className={`mt-0.5 text-xs ${statusTextColor(reviewStatus)}`}>
                    Status: {formatLabel(reviewStatus)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={generating}
                    onClick={handleGenerateClick}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                  >
                    {generating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {generating ? 'Drafting...' : content.trim() ? 'Regenerate Draft' : 'Generate Draft'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSave()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-navy-800"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Section
                  </button>
                  <button
                    type="button"
                    disabled={!content.trim()}
                    onClick={() => handleSave('APPROVED')}
                    className="rounded-lg border border-teal-700 bg-white px-3.5 py-2 text-xs font-medium text-teal-800 hover:bg-teal-50 disabled:opacity-40"
                  >
                    Approve (Human)
                  </button>
                </div>
              </div>

              {/* Linked requirements and approved evidence */}
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-700">Linked Confirmed Requirements</p>
                  <div className="mt-1.5 max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {confirmedReqs.length === 0 ? (
                      <p className="text-xs text-slate-500">No confirmed requirements yet.</p>
                    ) : (
                      confirmedReqs.map((r) => (
                        <label key={r.id} className="flex items-start gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={linkedReqIds.includes(r.id)}
                            onChange={() =>
                              setLinkedReqIds((prev) =>
                                prev.includes(r.id) ? prev.filter((x) => x !== r.id) : [...prev, r.id],
                              )
                            }
                            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300"
                          />
                          <span>{r.description}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700">Approved Non-Expired Evidence ({validEvidence.length})</p>
                  <div className="mt-1.5 max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-3">
                    {validEvidence.length === 0 ? (
                      <p className="text-xs text-slate-500">No approved non-expired evidence records available.</p>
                    ) : (
                      validEvidence.map((ev) => (
                        <label key={ev.id} className="flex items-start gap-2 text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={linkedEvIds.includes(ev.id)}
                            onChange={() =>
                              setLinkedEvIds((prev) =>
                                prev.includes(ev.id) ? prev.filter((x) => x !== ev.id) : [...prev, ev.id],
                              )
                            }
                            className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300"
                          />
                          <span>{ev.title}</span>
                        </label>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Drafting Instructions (Optional)</label>
                <input
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  placeholder="e.g. Emphasize accessibility, concise executive tone..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="proposal-section-content" className="text-xs font-semibold text-slate-700">
                    Section Content (Editable)
                  </label>
                  <select
                    value={reviewStatus}
                    onChange={(e) => setReviewStatus(e.target.value as SectionReviewStatus)}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                    aria-label="Section review status"
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="NEEDS_REVIEW">Needs Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>
                <textarea
                  id="proposal-section-content"
                  rows={12}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write section prose manually or click Generate Draft to create an evidence-grounded AI draft..."
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-3 text-sm leading-relaxed"
                />
              </div>

              {/* Integrity panels */}
              <div className="grid gap-4 border-t border-slate-200 pt-4 md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-semibold text-slate-900">Missing Information Panel</p>
                  {missingInfo.length === 0 ? (
                    <p className="mt-1 text-slate-500">No missing facts currently listed.</p>
                  ) : (
                    <ul className="mt-1.5 list-disc space-y-1 pl-4 text-amber-800">
                      {missingInfo.map((m, idx) => <li key={idx}>{m}</li>)}
                    </ul>
                  )}
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
                  <p className="font-semibold text-slate-900">Claim Verification Status</p>
                  {claims.length === 0 ? (
                    <p className="mt-1 text-slate-500">No structured claims recorded yet.</p>
                  ) : (
                    <ul className="mt-1.5 space-y-2">
                      {claims.map((c, idx) => (
                        <li key={idx}>
                          <span className={statusTextColor(c.supportStatus)}>{formatLabel(c.supportStatus)}</span>
                          {' — '}
                          <span className="text-slate-700">{c.text}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>

      <ConfirmDialog
        open={confirmRegen}
        title="Replace Existing Draft?"
        description="Regenerating will replace the current unsaved text inside the editor with a newly generated draft. Existing saved versions remain preserved in Version History."
        confirmLabel="Regenerate"
        onCancel={() => setConfirmRegen(false)}
        onConfirm={() => {
          setConfirmRegen(false);
          runGeneration();
        }}
      />
    </div>
  );
}
