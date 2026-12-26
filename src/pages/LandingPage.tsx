import { ArrowRight, CheckCircle2, FileSearch, Gauge, GitBranch, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../components/layout/PublicLayout';
import { useAppData } from '../context/AppDataContext';
import { Link } from '../lib/router';

const WORKFLOW_STEPS = [
  { num: '01', title: 'Opportunity & Source Intake', desc: 'Store grant calls, RFPs, and amendments with versioned source text.' },
  { num: '02', title: 'Requirement Extraction', desc: 'Separate mandatory conditions, scored criteria, and required documents with excerpts.' },
  { num: '03', title: 'Eligibility & Compliance', desc: 'Verify readiness against approved, non-expired organizational evidence.' },
  { num: '04', title: 'Proposal & Evaluation', desc: 'Draft grounded sections flagging [INFORMATION REQUIRED] gaps before human sign-off.' },
];

export function LandingPage() {
  const { state, getReadiness } = useAppData();
  const activeCount = state.opportunities.filter((o) => o.status !== 'ARCHIVED').length;
  const reqCount = state.requirements.filter((r) => r.reviewStatus === 'CONFIRMED').length;
  const approvedEvCount = state.evidence.filter((e) => e.verificationStatus === 'APPROVED').length;
  const sampleOpp = state.opportunities[0];
  const sampleReadiness = sampleOpp ? getReadiness(sampleOpp.id) : null;

  return (
    <PublicLayout>
      {/* Hero section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-[1200px] items-stretch gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center lg:col-span-7">
            <p className="text-xs font-semibold text-teal-700">Grant &amp; RFP Response Automation Platform</p>
            <h1 className="mt-3 max-w-2xl font-display text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl">
              From complex opportunities to confident proposals.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              BidPilot AI turns dense funding calls, tenders, and procurement documents into structured requirements, verified evidence mappings, editable proposals, and deterministic readiness tracking in one connected workspace.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/app"
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-5 py-3 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
              >
                Explore Live Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/features"
                className="inline-flex items-center whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Inspect Implemented Features
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500">
              No login required for demonstration · Preloaded with synthetic nonprofit records stored locally in your browser.
            </p>
          </div>

          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-6 lg:col-span-5">
            <div>
              <p className="text-xs font-semibold text-slate-500">Live Demonstration Snapshot</p>
              <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                {sampleOpp ? sampleOpp.title : 'Connected Opportunity Model'}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {sampleOpp ? `${sampleOpp.issuer} · ${sampleOpp.type}` : 'Northstar Community Services'}
              </p>

              <div className="mt-6 space-y-3 border-t border-slate-200 pt-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Active Opportunities</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">{activeCount}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Confirmed Requirements</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">{reqCount}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Approved Evidence Records</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">{approvedEvCount}</span>
                </div>
                {sampleReadiness && (
                  <div className="flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
                    <span className="text-slate-600">Sample Readiness</span>
                    <span className="font-mono font-bold text-navy-900 tabular-nums">
                      {sampleReadiness.overallScore !== null ? `${sampleReadiness.overallScore}%` : 'Not Calculated'}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {sampleReadiness && sampleReadiness.blockers.length > 0 && (
              <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <strong className="font-semibold">{sampleReadiness.blockers.length} mandatory blocker(s) visible</strong> — high completion percentages never hide unresolved mandatory requirements.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Workflow chain */}
      <section className="mx-auto max-w-[1200px] px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            One connected workflow anchored to every Opportunity.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Every module reads from and writes to the same repository so updates in Evidence, Compliance, or Proposal drafting propagate immediately across Readiness and Traceability.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((step) => (
            <div key={step.num} className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="font-mono text-xs font-semibold text-teal-700">{step.num}.</p>
              <h3 className="mt-2 font-display text-base font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Capabilities bento */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Built for factual integrity and human oversight
          </h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 lg:col-span-2">
              <FileSearch className="h-5 w-5 text-navy-900" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                Strict AI-to-code separation
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Gemini handles language analysis, requirement extraction, evidence matching, proposal drafting, and evaluation commentary on the server side. Deterministic application code handles ID generation, schema validation, evidence expiry checks, readiness math, persistence, and audit logging.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <ShieldCheck className="h-5 w-5 text-teal-700" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                Verified evidence rules
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Draft, rejected, and expired records are blocked from being counted as verified support.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6">
              <Gauge className="h-5 w-5 text-navy-900" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                Deterministic readiness
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Weighted 40/25/15/10/10 scoring excludes N/A categories honestly and lists mandatory blockers separately.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 lg:col-span-2">
              <GitBranch className="h-5 w-5 text-teal-700" />
              <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                End-to-end requirement traceability
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Inspect the real chain from Source Document to Requirement, Eligibility, Compliance, Evidence, Proposal Section, Evaluation, and Human Review. Missing relationships are flagged explicitly instead of fabricated.
              </p>
            </div>
          </div>

          <div className="mt-10 grid gap-4 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <Link to="/demo-user" className="group flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-800 hover:border-navy-900">
              <span>Demo User Guide</span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-900" />
            </Link>
            <Link to="/demo-admin" className="group flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-800 hover:border-navy-900">
              <span>Demo Admin Guide</span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-900" />
            </Link>
            <Link to="/presentation" className="group flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-800 hover:border-navy-900">
              <span>Product Presentation</span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-900" />
            </Link>
            <Link to="/pitchdeck" className="group flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-800 hover:border-navy-900">
              <span>Pitch Deck</span>
              <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-navy-900" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="bg-navy-900 py-14 text-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Walk through the entire workflow now.
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Create an opportunity, analyze RFP text, approve evidence, draft proposal sections, and inspect audit history with persistent browser storage.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/app/opportunities"
              className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 transition-colors"
            >
              <CheckCircle2 className="h-4 w-4" />
              Open Opportunities
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
