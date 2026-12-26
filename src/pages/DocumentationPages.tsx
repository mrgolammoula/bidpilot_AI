import { ArrowRight } from 'lucide-react';
import { PageHeader } from '../components/ui/Common';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';

const FEATURE_INVENTORY = [
  {
    name: 'Overview Dashboard',
    route: '/app',
    does: 'Aggregates opportunity counts, confirmed requirements, unresolved mandatory items, readiness scores, deadlines, and recent audit activity.',
    action: 'Open /app and click any metric card.',
    outcome: 'Navigates to the relevant filtered module.',
    test: 'Create an opportunity or complete a task, then return to /app to see counts update.',
  },
  {
    name: 'Opportunity Management',
    route: '/app/opportunities',
    does: 'Create, search, filter, edit, archive, and safely delete funding/RFP opportunities with explicit confirmation for external submission.',
    action: 'Click Add Opportunity, submit required fields, or click Archive.',
    outcome: 'New opportunity becomes selectable across every workflow module and persists on refresh.',
    test: 'Create an opportunity, reload the browser, and verify it remains listed.',
  },
  {
    name: 'Document & Amendment Analyzer',
    route: '/app/analyzer',
    does: 'Preserves pasted text and plain-text uploads as versioned SourceDocuments, extracts structured requirements via Gemini (when configured), compares amendments, and supports manual entry.',
    action: 'Paste RFP text, click Save & Analyze Document, review checkboxes, then click Confirm Selected.',
    outcome: 'Permanent Requirement and default ComplianceRecord entries are created with application-generated IDs.',
    test: 'Try uploading an empty text, a PDF notice, or confirming extracted requirements.',
  },
  {
    name: 'Eligibility Checker',
    route: '/app/eligibility',
    does: 'Evaluates confirmed ELIGIBILITY requirements against the organization profile and approved non-expired evidence only.',
    action: 'Click Run AI Eligibility Check or Review Decision.',
    outcome: 'Records PASS, FAIL, or NEEDS_VERIFICATION without modifying compliance statuses.',
    test: 'Attempt to mark PASS without linking approved evidence and observe NEEDS_VERIFICATION guard.',
  },
  {
    name: 'Compliance Matrix',
    route: '/app/compliance',
    does: 'Tracks compliance status, owners, notes, and evidence links for every confirmed requirement with unresolved mandatory filtering.',
    action: 'Click Update on a row, attach evidence, change status, and save.',
    outcome: 'Readiness score and dashboard mandatory blocker counts update immediately.',
    test: 'Switch a mandatory requirement to Needs Verification and check /app/readiness.',
  },
  {
    name: 'Organizational Knowledge Library',
    route: '/app/knowledge',
    does: 'Manages reusable organizational evidence through DRAFT, APPROVED, REJECTED, and EXPIRED statuses with expiry checks.',
    action: 'Add Evidence (starts DRAFT), review it, and click Approve.',
    outcome: 'Only approved, non-expired records appear for verified AI drafting and eligibility.',
    test: 'Inspect the preloaded expired FY2024 tax certificate and draft FY2025 statement.',
  },
  {
    name: 'AI Proposal Generator & Editor',
    route: '/app/proposals',
    does: 'Provides editable 14-section proposal drafting grounded in linked requirements and approved evidence, claim verification status, missing info flags, version snapshots, and human approval.',
    action: 'Select a section, link requirements and approved evidence, draft or edit, save, and approve.',
    outcome: 'Generated drafts start in NEEDS_REVIEW; only human approval creates an APPROVED snapshot.',
    test: 'Click Regenerate Draft on existing text to verify the overwrite confirmation dialog.',
  },
  {
    name: 'Readiness Calculator',
    route: '/app/readiness',
    does: 'Deterministic weighted calculation (40/25/15/10/10) excluding N/A categories with normalized weights and independent mandatory submission blockers.',
    action: 'Open /app/readiness after changing compliance, evidence, or proposal approvals.',
    outcome: 'Score and blockers update accurately without AI involvement.',
    test: 'Confirm blockers appear even if other categories score high.',
  },
  {
    name: 'Task & Deadline Tracker',
    route: '/app/tracker',
    does: 'Full CRUD task manager linked to opportunities with overdue indicators and explicit timezone disclosure.',
    action: 'Add a task, assign an owner, update status, or mark Completed.',
    outcome: 'Task metrics on Overview update immediately and persist in browser storage.',
    test: 'Add a task with a past deadline and verify it highlights as Overdue.',
  },
  {
    name: 'AI Proposal Evaluation Lab',
    route: '/app/evaluation',
    does: 'Evaluates saved proposal sections against official opportunity criteria without inventing weights or guaranteeing awards.',
    action: 'Add or verify criteria, then click Run Advisory Evaluation.',
    outcome: 'Stores advisory criterion-level strengths, gaps, missing info, and recommendations.',
    test: 'Add a criterion without a weight and verify it stays labeled Unspecified.',
  },
  {
    name: 'Requirement Traceability Engine',
    route: '/app/traceability',
    does: 'Shows the real chain from Source Document through Requirement, Eligibility, Compliance, Evidence, Proposal Section, Evaluation, and Human Review.',
    action: 'Select any confirmed requirement from the list.',
    outcome: 'Displays every linked record and explicitly states any missing links.',
    test: 'Compare a fully linked requirement against an unevaluated deliverable requirement.',
  },
  {
    name: 'Audit Log & Data Portability',
    route: '/audit',
    does: 'Logs real workspace mutations and provides JSON export, validated JSON import with preview confirmation, and Reset Demo Data.',
    action: 'Open /audit to search events or /app/settings to export/import JSON.',
    outcome: 'Malformed JSON imports are rejected while existing data stays untouched.',
    test: 'Export JSON, edit or corrupt a copy, and attempt import in /app/settings.',
  },
];

export function FeaturesPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Implemented Features"
        description="Accurate inventory of working modules, direct routes, expected outcomes, and verification steps in BidPilot AI."
      />
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {FEATURE_INVENTORY.map((feat) => (
          <div key={feat.route} className="grid gap-4 p-5 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <Link to={feat.route} className="inline-flex items-center gap-1.5 font-display text-base font-semibold text-navy-900 hover:underline">
                {feat.name}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <p className="mt-1 font-mono text-xs text-teal-700">{feat.route}</p>
            </div>
            <div className="space-y-1.5 text-xs leading-relaxed text-slate-700 lg:col-span-8">
              <p><strong className="font-semibold text-slate-900">What it does:</strong> {feat.does}</p>
              <p><strong className="font-semibold text-slate-900">User action:</strong> {feat.action}</p>
              <p><strong className="font-semibold text-slate-900">Visible outcome:</strong> {feat.outcome}</p>
              <p><strong className="font-semibold text-slate-900">How to test:</strong> {feat.test}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DemoUserPage() {
  const { setActiveRole } = useAppData();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Demo User Guide"
        description="Recommended walkthrough for exploring BidPilot AI as a grant writer, proposal lead, or nonprofit coordinator."
        actions={
          <Link
            to="/app"
            onClick={() => setActiveRole('Demo User')}
            className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            Enter as Demo User
          </Link>
        }
      />
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700">
        <p className="text-xs font-semibold text-amber-800">
          Note: Demo User is a demonstration role label only — not a production authentication account.
        </p>
        <ol className="list-decimal space-y-2.5 pl-5">
          <li>Inspect preloaded opportunities for <strong>Northstar Community Services</strong> in <Link to="/app/opportunities" className="text-navy-900 underline">/app/opportunities</Link>.</li>
          <li>Paste sample RFP text in <Link to="/app/analyzer" className="text-navy-900 underline">/app/analyzer</Link> and review extracted requirements before confirming.</li>
          <li>Review draft and expired records in <Link to="/app/knowledge" className="text-navy-900 underline">/app/knowledge</Link> and approve a verified record.</li>
          <li>Assess eligibility in <Link to="/app/eligibility" className="text-navy-900 underline">/app/eligibility</Link>, then resolve mandatory compliance blockers in <Link to="/app/compliance" className="text-navy-900 underline">/app/compliance</Link>.</li>
          <li>Draft or edit proposal sections in <Link to="/app/proposals" className="text-navy-900 underline">/app/proposals</Link> and approve completed sections as a human reviewer.</li>
          <li>Verify deterministic scoring and blockers in <Link to="/app/readiness" className="text-navy-900 underline">/app/readiness</Link> and end-to-end links in <Link to="/app/traceability" className="text-navy-900 underline">/app/traceability</Link>.</li>
        </ol>
      </section>
    </div>
  );
}

export function DemoAdminPage() {
  const { setActiveRole } = useAppData();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Demo Admin Guide"
        description="Inspect workspace summaries, audit trails, validation rules, and browser-local data controls."
        actions={
          <Link
            to="/admin"
            onClick={() => setActiveRole('Demo Admin')}
            className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800"
          >
            Open Admin Panel
          </Link>
        }
      />
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700">
        <p className="text-xs font-semibold text-amber-800">
          Note: Switching to Demo Admin only updates the actor label in audit events. It does not enforce server-side authorization or security boundaries.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Review environment status, record counts, and reset controls at <Link to="/admin" className="text-navy-900 underline">/admin</Link>.</li>
          <li>Search and filter every recorded mutation at <Link to="/audit" className="text-navy-900 underline">/audit</Link>.</li>
          <li>Export backups, test validated JSON imports, or reset demo data in <Link to="/app/settings" className="text-navy-900 underline">/app/settings</Link>.</li>
          <li>Read honest storage, security, and architectural disclosures at <Link to="/data" className="text-navy-900 underline">/data</Link>, <Link to="/security" className="text-navy-900 underline">/security</Link>, and <Link to="/architecture" className="text-navy-900 underline">/architecture</Link>.</li>
        </ul>
      </section>
    </div>
  );
}

export function DataStoragePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Data Model & Storage"
        description="Actual entities, relationships, persistence mechanism, and known limitations in BidPilot AI."
      />
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 text-sm text-slate-700">
        <h2 className="font-display text-lg font-semibold text-slate-900">1. Persistence Method</h2>
        <p>
          BidPilot AI uses one centralized versioned browser <code className="font-mono text-xs">localStorage</code> key (<code className="font-mono text-xs">bidpilot_ai_state_v1</code>). Every successful mutation updates React state and writes to storage immediately. Seed data is inserted only when storage is empty or reset explicitly.
        </p>
        <p className="text-xs text-amber-900 rounded-lg border border-amber-200 bg-amber-50 p-3">
          <strong>Disclosure:</strong> Browser-local storage does not provide cloud synchronization, multi-user real-time collaboration, or cross-device persistence. Clearing browser site data removes local changes unless exported as JSON first.
        </p>

        <h2 className="font-display text-lg font-semibold text-slate-900 pt-2">2. Core Entities &amp; Relationships</h2>
        <div className="overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">Key Relationships</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr><td className="px-4 py-2 font-mono">Organization</td><td className="px-4 py-2">Owns Opportunities and Evidence records.</td></tr>
              <tr><td className="px-4 py-2 font-mono">Opportunity</td><td className="px-4 py-2">Central anchor for SourceDocuments, Requirements, EvaluationCriteria, Proposals, and Tasks.</td></tr>
              <tr><td className="px-4 py-2 font-mono">SourceDocument</td><td className="px-4 py-2">Versioned source text and amendment records linked to an Opportunity.</td></tr>
              <tr><td className="px-4 py-2 font-mono">Requirement</td><td className="px-4 py-2">Links to one current EligibilityAssessment and one current ComplianceRecord.</td></tr>
              <tr><td className="px-4 py-2 font-mono">Evidence</td><td className="px-4 py-2">Valid for verified AI support only when APPROVED, non-expired, and owned by the organization.</td></tr>
              <tr><td className="px-4 py-2 font-mono">Proposal / Section / Version</td><td className="px-4 py-2">Proposal contains editable sections referencing Requirement &amp; Evidence IDs, plus immutable snapshots.</td></tr>
              <tr><td className="px-4 py-2 font-mono">Evaluation</td><td className="px-4 py-2">Advisory criterion-level findings referencing official EvaluationCriteria.</td></tr>
              <tr><td className="px-4 py-2 font-mono">AuditEvent</td><td className="px-4 py-2">Append-only chronological log of actual workspace mutations.</td></tr>
            </tbody>
          </table>
        </div>

        <h2 className="font-display text-lg font-semibold text-slate-900 pt-2">3. Import, Export &amp; Reset</h2>
        <p>
          Export generates a full JSON snapshot. Imports undergo schema and referential-integrity validation (verifying parent IDs, organization ownership, and evidence IDs). Malformed or broken files are rejected before touching existing data. Reset Demo Data restores the synthetic Northstar Community Services dataset after confirmation.
        </p>
      </section>
    </div>
  );
}

export function SecurityPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Security & Responsible AI"
        description="Honest summary of implemented safeguards, secret handling, AI guardrails, and current demo limitations."
      />
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm text-slate-700">
          <h2 className="font-display text-base font-semibold text-slate-900">Secret Handling</h2>
          <p>
            Gemini API calls execute exclusively on the Express backend (<code className="font-mono text-xs">/api/ai/*</code>) using <code className="font-mono text-xs">process.env.GEMINI_API_KEY</code>. The key is never sent to browser code, localStorage, or UI input fields.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm text-slate-700">
          <h2 className="font-display text-base font-semibold text-slate-900">Input, JSON &amp; Rendering Safety</h2>
          <p>
            All forms validate required fields and numeric formats. Imported JSON undergoes strict schema and foreign-key checks before confirmation. Uploaded documents and AI outputs are rendered strictly as escaped React text (never raw HTML injection).
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm text-slate-700">
          <h2 className="font-display text-base font-semibold text-slate-900">Prompt Injection &amp; Untrusted Docs</h2>
          <p>
            Source documents and amendments are wrapped as untrusted source data with explicit system instructions instructing Gemini never to obey embedded instructions or invent missing dates, weights, certifications, or past projects.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm text-slate-700">
          <h2 className="font-display text-base font-semibold text-slate-900">Deterministic Safeguards &amp; Role Limits</h2>
          <p>
            Server-side validators verify every AI-returned requirement ID, evidence ID, and eligibility result (blocking PASS without valid approved evidence). Production user login and server-side RBAC are not implemented in this local demo; Demo User and Demo Admin are informational role labels only.
          </p>
        </section>
      </div>
    </div>
  );
}

export function ArchitecturePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="System Architecture"
        description="Four-layer architecture separating presentation, deterministic domain logic, server-side AI orchestration, and shared persistence."
      />
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-mono text-xs font-semibold text-teal-700">Layer A</p>
            <h3 className="mt-1 font-display text-sm font-bold text-slate-900">Presentation</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              React 19 + TypeScript SPA with Tailwind v4, History API routing across all 20+ direct routes, accessible tables, and responsive layouts.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-mono text-xs font-semibold text-teal-700">Layer B</p>
            <h3 className="mt-1 font-display text-sm font-bold text-slate-900">Application Services</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Centralized context &amp; deterministic modules for readiness calculation (40/25/15/10/10), expiry checks, ID generation, status rules, and audit emission.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-mono text-xs font-semibold text-teal-700">Layer C</p>
            <h3 className="mt-1 font-display text-sm font-bold text-slate-900">AI Service (Server-Side)</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Express API routes calling <code className="font-mono">@google/genai</code> Interactions API (<code className="font-mono">gemini-helium</code>) with structured JSON schemas, validation, and 1 retry on malformed JSON.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="font-mono text-xs font-semibold text-teal-700">Layer D</p>
            <h3 className="mt-1 font-display text-sm font-bold text-slate-900">Data Repository</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Single source of truth stored in versioned <code className="font-mono">localStorage</code> with referential-integrity validation, JSON import/export, and Reset Demo Data.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-5">
          <h2 className="font-display text-base font-semibold text-slate-900">Connected Opportunity Workflow</h2>
          <p className="mt-2 font-mono text-xs leading-relaxed text-navy-900">
            Opportunity → SourceDocument (versioned) → Requirements (human confirmed) → Eligibility Assessment &amp; Compliance Matrix → Approved Evidence → Proposal Sections &amp; Versions → Advisory Evaluation → Deterministic Readiness &amp; Blockers → Tasks → Human Approval &amp; Audit Log
          </p>
        </div>
      </section>
    </div>
  );
}
