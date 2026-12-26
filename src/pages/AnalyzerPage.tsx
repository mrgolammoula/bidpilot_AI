import React, { useState } from 'react';
import { FileSearch, Loader2, Plus, Upload } from 'lucide-react';
import {
  EmptyState,
  NoticeBanner,
  PageHeader,
  formatLabel,
  statusTextColor,
} from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import {
  analyzeAmendmentWithAi,
  analyzeDocumentWithAi,
  type AmendmentAnalysisResult,
  type DocumentAnalysisResult,
} from '../services/aiService';
import type { RequirementCategory, RequirementPriority } from '../types/domain';

const CATEGORIES: RequirementCategory[] = [
  'ELIGIBILITY',
  'TECHNICAL',
  'FINANCIAL',
  'DOCUMENT',
  'DELIVERABLE',
  'EVALUATION',
  'SUBMISSION',
  'OTHER',
];
const PRIORITIES: RequirementPriority[] = ['MANDATORY', 'OPTIONAL', 'SCORED', 'INFORMATIONAL'];

export function AnalyzerPage() {
  const {
    state,
    selectedOpportunity,
    addSourceDocument,
    updateSourceDocumentStatus,
    confirmExtractedRequirements,
    addManualRequirement,
    saveAmendmentAnalysis,
    markAmendmentReviewed,
  } = useAppData();

  const [mode, setMode] = useState<'new' | 'amendment'>('new');
  const [docName, setDocName] = useState('');
  const [docText, setDocText] = useState('');
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error' | 'warning'; message: string } | null>(null);
  const [savedDocId, setSavedDocId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<DocumentAnalysisResult | null>(null);
  const [selectedTempIds, setSelectedTempIds] = useState<Set<string>>(new Set());
  const [amendmentResult, setAmendmentResult] = useState<AmendmentAnalysisResult | null>(null);

  // Manual entry form
  const [manual, setManual] = useState({
    description: '',
    category: 'TECHNICAL' as RequirementCategory,
    priority: 'MANDATORY' as RequirementPriority,
    requiresEvidence: false,
    sourceExcerpt: '',
    sourceLocation: '',
  });

  if (!selectedOpportunity) {
    return (
      <EmptyState
        title="No opportunity selected"
        description="Create an opportunity first before uploading or analyzing source documents."
      />
    );
  }

  const oppDocs = state.sourceDocuments.filter((d) => d.opportunityId === selectedOpportunity.id);
  const oppReqs = state.requirements.filter((r) => r.opportunityId === selectedOpportunity.id && r.reviewStatus === 'CONFIRMED');
  const oppAmendments = state.amendmentAnalyses.filter((a) => a.opportunityId === selectedOpportunity.id);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileNotice(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setDocName(file.name);
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.pdf') || lower.endsWith('.docx') || lower.endsWith('.doc')) {
      setFileNotice(
        `Automated binary extraction for ${file.name} (PDF/DOCX) is not available in this browser-only runtime. Please paste the extracted text below so the document version can still be preserved and analyzed honestly.`,
      );
      return;
    }
    try {
      const text = await file.text();
      if (!text.trim()) {
        setFileNotice('Selected file appears empty. Paste document text below instead.');
        return;
      }
      setDocText(text);
    } catch {
      setFileNotice('Could not read text from the selected file. Please paste the text manually.');
    }
  };

  const handleAnalyze = async () => {
    setFeedback(null);
    setAnalysis(null);
    setAmendmentResult(null);

    if (docText.trim().length < 20) {
      setFeedback({ tone: 'error', message: 'Please paste or upload at least 20 characters of readable document text.' });
      return;
    }

    const docRes = addSourceDocument({
      opportunityId: selectedOpportunity.id,
      name: docName.trim() || (mode === 'amendment' ? 'Amendment Notice' : 'Source Document'),
      type: 'text/plain',
      extractedText: docText.trim(),
      sourceNotes: mode === 'amendment' ? 'Saved as amendment version.' : 'Saved for requirement extraction.',
      processingStatus: 'PROCESSING',
    });

    if (!docRes.ok || !docRes.data) {
      setFeedback({ tone: 'error', message: docRes.error || 'Failed to save source document.' });
      return;
    }

    const createdDoc = docRes.data;
    setSavedDocId(createdDoc.id);
    setLoading(true);

    try {
      if (mode === 'new') {
        const res = await analyzeDocumentWithAi(createdDoc.name, createdDoc.extractedText);
        setAnalysis(res);
        setSelectedTempIds(new Set(res.requirements.map((r) => r.tempId)));
        updateSourceDocumentStatus(createdDoc.id, 'COMPLETED', `Extracted ${res.requirements.length} candidate requirements.`);
        setFeedback({
          tone: 'success',
          message: `Analysis complete. Review ${res.requirements.length} extracted item(s) below and select which ones to confirm into permanent records.`,
        });
      } else {
        const res = await analyzeAmendmentWithAi(createdDoc.extractedText, oppReqs);
        setAmendmentResult(res);
        saveAmendmentAnalysis({
          opportunityId: selectedOpportunity.id,
          sourceDocumentId: createdDoc.id,
          ...res,
        });
        updateSourceDocumentStatus(createdDoc.id, 'NEEDS_MANUAL_REVIEW', 'Amendment saved and analyzed for human comparison.');
        setFeedback({
          tone: 'success',
          message: 'Amendment saved as a new document version and compared against existing confirmed requirements. Nothing was overwritten automatically.',
        });
      }
    } catch (err) {
      updateSourceDocumentStatus(
        createdDoc.id,
        'NEEDS_MANUAL_REVIEW',
        err instanceof Error ? err.message : 'AI analysis failed.',
      );
      setFeedback({
        tone: 'warning',
        message: `${err instanceof Error ? err.message : 'AI analysis failed.'} Your source document (v${createdDoc.version}) is preserved below so you can add requirements manually.`,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSelected = () => {
    if (!analysis) return;
    const chosen = analysis.requirements.filter((r) => selectedTempIds.has(r.tempId));
    if (chosen.length === 0) {
      setFeedback({ tone: 'error', message: 'Select at least one extracted requirement to confirm.' });
      return;
    }
    const res = confirmExtractedRequirements({
      opportunityId: selectedOpportunity.id,
      sourceDocumentId: savedDocId,
      requirements: chosen.map((r) => ({
        description: r.description,
        category: r.category,
        priority: r.priority,
        mandatory: r.mandatory,
        sourceExcerpt: r.sourceExcerpt,
        sourceLocation: r.sourceLocation,
        confidence: r.confidence,
      })),
      criteria: analysis.evaluationCriteria.map((c) => ({
        description: c.description,
        officialWeight: c.officialWeight,
        sourceExcerpt: c.sourceExcerpt,
      })),
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Failed to confirm requirements.' });
      return;
    }
    setAnalysis(null);
    setSelectedTempIds(new Set());
    setFeedback({
      tone: 'success',
      message: `Confirmed ${chosen.length} requirement(s) with permanent application IDs and created default compliance records.`,
    });
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addManualRequirement({
      opportunityId: selectedOpportunity.id,
      sourceDocumentId: savedDocId ?? oppDocs[0]?.id ?? null,
      ...manual,
    });
    if (!res.ok) {
      setFeedback({ tone: 'error', message: res.error || 'Failed to add manual requirement.' });
      return;
    }
    setManual({ description: '', category: 'TECHNICAL', priority: 'MANDATORY', requiresEvidence: false, sourceExcerpt: '', sourceLocation: '' });
    setFeedback({ tone: 'success', message: 'Manual requirement confirmed and linked to Compliance Matrix.' });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document & Amendment Analyzer"
        description={`Convert source text into structured, human-confirmed requirements for "${selectedOpportunity.title}". Documents are treated strictly as untrusted source material.`}
      />

      {feedback && (
        <NoticeBanner tone={feedback.tone} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </NoticeBanner>
      )}

      {/* Input panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('new')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                mode === 'new' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Source Document Extraction
            </button>
            <button
              type="button"
              onClick={() => setMode('amendment')}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                mode === 'amendment' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Amendment Comparison (New Version)
            </button>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" />
            Upload Plain Text (.txt / .md)
            <input type="file" accept=".txt,.md,.csv,.pdf,.docx" onChange={handleFileChange} className="sr-only" />
          </label>
        </div>

        {fileNotice && <NoticeBanner tone="warning">{fileNotice}</NoticeBanner>}

        <div>
          <label htmlFor="analyzer-doc-name" className="block text-xs font-semibold text-slate-700">
            Document Name
          </label>
          <input
            id="analyzer-doc-name"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
            placeholder={mode === 'amendment' ? 'e.g. RFP Addendum #2 — Extended Deadline' : 'e.g. Grant Call Guidelines v1'}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="analyzer-doc-text" className="block text-xs font-semibold text-slate-700">
            Paste Document Text *
          </label>
          <textarea
            id="analyzer-doc-text"
            rows={8}
            value={docText}
            onChange={(e) => setDocText(e.target.value)}
            placeholder="Paste grant call guidelines, RFP instructions, eligibility conditions, required documents, evaluation criteria, or amendment text..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs leading-relaxed"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Source versions are always preserved. Extracted items are never confirmed automatically.
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSearch className="h-4 w-4" />}
            {loading ? 'Analyzing...' : mode === 'amendment' ? 'Save & Compare Amendment' : 'Save & Analyze Document'}
          </button>
        </div>
      </section>

      {/* AI Extracted Review Panel */}
      {analysis && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">Review Extracted Requirements</h2>
              <p className="text-xs text-slate-600">
                Select verified items to confirm into permanent Requirement records with application-generated IDs.
              </p>
            </div>
            <button
              type="button"
              onClick={handleConfirmSelected}
              className="whitespace-nowrap shrink-0 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
            >
              Confirm Selected ({selectedTempIds.size})
            </button>
          </div>

          <div className="grid gap-3 rounded-lg bg-slate-50 p-4 text-xs text-slate-700 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="font-semibold text-slate-500">Detected Title:</span>{' '}
              {analysis.opportunity.title || 'Unspecified'}
            </div>
            <div>
              <span className="font-semibold text-slate-500">Issuer:</span>{' '}
              {analysis.opportunity.issuer || 'Unspecified'}
            </div>
            <div>
              <span className="font-semibold text-slate-500">Deadline:</span>{' '}
              {analysis.opportunity.deadline || 'Unspecified'} ({analysis.opportunity.deadlineTimezone || 'tz unspecified'})
            </div>
            <div>
              <span className="font-semibold text-slate-500">Funding:</span>{' '}
              {analysis.opportunity.fundingAmount !== null
                ? `${analysis.opportunity.currency || ''} ${analysis.opportunity.fundingAmount.toLocaleString()}`
                : 'Unspecified'}
            </div>
          </div>

          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
            {analysis.requirements.map((req) => {
              const checked = selectedTempIds.has(req.tempId);
              return (
                <label key={req.tempId} className="flex cursor-pointer items-start gap-3 p-4 hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => {
                      const next = new Set(selectedTempIds);
                      if (checked) next.delete(req.tempId);
                      else next.add(req.tempId);
                      setSelectedTempIds(next);
                    }}
                    className="mt-1 h-4 w-4 rounded border-slate-300"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-medium text-slate-900">{req.description}</p>
                    <p className="text-xs text-slate-500">
                      {formatLabel(req.category)} · {formatLabel(req.priority)}
                      {req.sourceLocation ? ` · ${req.sourceLocation}` : ' · Location unspecified'}
                      {` · Confidence ${(req.confidence * 100).toFixed(0)}%`}
                      {req.ambiguous ? ' · Flagged ambiguous for review' : ''}
                    </p>
                    {req.sourceExcerpt && (
                      <p className="mt-1 text-xs italic text-slate-600">“{req.sourceExcerpt}”</p>
                    )}
                  </div>
                </label>
              );
            })}
          </div>

          {analysis.evaluationCriteria.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Detected Evaluation Criteria</h3>
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {analysis.evaluationCriteria.map((c) => (
                  <li key={c.tempId}>
                    • {c.description}{' '}
                    <span className="font-mono text-slate-500">
                      {c.officialWeight !== null ? `(${c.officialWeight} official pts/%)` : '(weight unspecified)'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(analysis.ambiguities.length > 0 || analysis.missingInformation.length > 0) && (
            <div className="grid gap-4 md:grid-cols-2">
              {analysis.ambiguities.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <p className="font-semibold">Ambiguities Flagged</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {analysis.ambiguities.map((a, i) => <li key={i}>{a}</li>)}
                  </ul>
                </div>
              )}
              {analysis.missingInformation.length > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">Missing Source Information</p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {analysis.missingInformation.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Amendment comparison preview */}
      {amendmentResult && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 space-y-3 text-sm text-amber-950">
          <h2 className="font-display text-lg font-semibold">Amendment Comparison (Pending Human Review)</h2>
          <p className="text-xs leading-relaxed">{amendmentResult.summary}</p>
          {amendmentResult.deadlineChange && (
            <p className="text-xs font-semibold">Deadline Change Noted: {amendmentResult.deadlineChange}</p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-xs font-semibold">Potential New Requirements ({amendmentResult.newRequirements.length})</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                {amendmentResult.newRequirements.map((r, i) => (
                  <li key={i}>{r.description} ({formatLabel(r.priority)})</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-xs font-semibold">Potentially Modified Requirements ({amendmentResult.modifiedRequirements.length})</p>
              <ul className="mt-1 list-disc space-y-1 pl-4 text-xs">
                {amendmentResult.modifiedRequirements.map((m, i) => (
                  <li key={i}>{m.existingRequirementId}: {m.changeSummary}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Manual Requirement Fallback */}
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">Add Requirement Manually</h2>
        <p className="mt-1 text-xs text-slate-600">
          Always available even when AI services are unavailable or when adding requirements from unparsed PDFs/DOCX files.
        </p>
        <form onSubmit={handleManualAdd} className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label htmlFor="manual-req-desc" className="block text-xs font-semibold text-slate-700">Description *</label>
            <input
              id="manual-req-desc"
              required
              value={manual.description}
              onChange={(e) => setManual({ ...manual, description: e.target.value })}
              placeholder="e.g. Submit audited financial statement for prior fiscal year"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="manual-req-cat" className="block text-xs font-semibold text-slate-700">Category</label>
            <select
              id="manual-req-cat"
              value={manual.category}
              onChange={(e) => setManual({ ...manual, category: e.target.value as RequirementCategory })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {CATEGORIES.map((c) => <option key={c} value={c}>{formatLabel(c)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="manual-req-prio" className="block text-xs font-semibold text-slate-700">Priority</label>
            <select
              id="manual-req-prio"
              value={manual.priority}
              onChange={(e) => setManual({ ...manual, priority: e.target.value as RequirementPriority })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {PRIORITIES.map((p) => <option key={p} value={p}>{formatLabel(p)}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="manual-req-excerpt" className="block text-xs font-semibold text-slate-700">Source Excerpt</label>
            <input
              id="manual-req-excerpt"
              value={manual.sourceExcerpt}
              onChange={(e) => setManual({ ...manual, sourceExcerpt: e.target.value })}
              placeholder="Optional verbatim excerpt"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="manual-req-loc" className="block text-xs font-semibold text-slate-700">Source Location</label>
            <input
              id="manual-req-loc"
              value={manual.sourceLocation}
              onChange={(e) => setManual({ ...manual, sourceLocation: e.target.value })}
              placeholder="Leave blank if unspecified"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex items-center justify-between md:col-span-2">
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={manual.requiresEvidence}
                onChange={(e) => setManual({ ...manual, requiresEvidence: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              Requires supporting approved evidence
            </label>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
            >
              <Plus className="h-4 w-4" />
              Add Requirement
            </button>
          </div>
        </form>
      </section>

      {/* Document version history */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-display text-base font-semibold text-slate-900">Source Document Versions ({oppDocs.length})</h2>
        </div>
        <div className="divide-y divide-slate-200">
          {oppDocs.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No source documents saved for this opportunity yet.</p>
          ) : (
            oppDocs.map((doc) => (
              <div key={doc.id} className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {doc.name} <span className="font-mono text-xs text-slate-500">v{doc.version}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {new Date(doc.uploadedAt).toLocaleString()} · {doc.extractedText.length.toLocaleString()} characters
                    {doc.sourceNotes ? ` · ${doc.sourceNotes}` : ''}
                  </p>
                </div>
                <span className={`text-xs ${statusTextColor(doc.processingStatus)}`}>
                  {formatLabel(doc.processingStatus)}
                </span>
              </div>
            ))
          )}
        </div>
        {oppAmendments.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 space-y-2">
            <p className="text-xs font-semibold text-slate-700">Saved Amendment Reviews</p>
            {oppAmendments.map((amd) => (
              <div key={amd.id} className="flex items-center justify-between gap-4 text-xs">
                <span className="text-slate-700">{amd.summary}</span>
                {amd.reviewed ? (
                  <span className="font-semibold text-teal-700">Reviewed</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => markAmendmentReviewed(amd.id)}
                    className="whitespace-nowrap rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Mark Reviewed
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
