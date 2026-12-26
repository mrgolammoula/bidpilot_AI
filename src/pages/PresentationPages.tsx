import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader } from '../components/ui/Common';
import { Link } from '../lib/router';

const REVENUE_PROJECTIONS = [
  { year: 1, smb: 500, ent: 2, revenue: '$1.7M' },
  { year: 2, smb: 2000, ent: 27, revenue: '$8.7M' },
  { year: 3, smb: 4000, ent: 120, revenue: '$24.0M' },
  { year: 4, smb: 15000, ent: 125, revenue: '$57.5M' },
  { year: 5, smb: 20000, ent: 400, revenue: '$100.0M' },
];

const SLIDES = [
  {
    num: '01',
    title: 'The Problem',
    body: 'Nonprofits, startups, consultants, and enterprise bid teams lose weeks parsing dense grants, tenders, and procurement RFPs across disconnected spreadsheets, docs, and folders.',
  },
  {
    num: '02',
    title: 'Current Workflow Challenges',
    body: 'Missed mandatory conditions, expired certificates, unsupported claims, inconsistent proposal sections, and unclear deadlines jeopardize otherwise strong submissions.',
  },
  {
    num: '03',
    title: 'BidPilot AI Solution',
    body: 'One centralized Opportunity-anchored workspace connecting document analysis, requirement extraction, eligibility checks, compliance tracking, verified evidence, proposal drafting, and human sign-off.',
  },
  {
    num: '04',
    title: 'Connected Product Workflow',
    body: 'Opportunity → Document → Requirements → Eligibility → Compliance → Evidence → Proposal → Evaluation → Readiness → Tasks → Human Approval.',
  },
  {
    num: '05',
    title: 'Core Implemented Features',
    body: 'Live repository across Dashboard, Opportunities, Document & Amendment Analyzer, Eligibility Checker, Compliance Matrix, Knowledge Library, 14-section Proposal Editor, Deterministic Readiness, Task Tracker, Evaluation Lab, Traceability, and Audit Log.',
  },
  {
    num: '06',
    title: 'AI Engineering Architecture',
    body: 'Server-side Gemini Interactions API handles structured extraction, drafting, and advisory evaluation. Deterministic code owns IDs, schema validation, expiry checks, readiness math, persistence, and audit events.',
  },
  {
    num: '07',
    title: 'Target Market',
    body: 'NGOs and nonprofits, startups and small businesses, enterprise proposal teams, grant writers and consultants, and procurement participants.',
  },
  {
    num: '08',
    title: 'Illustrative Revenue Model',
    body: 'Subscription tiers: SMB/NGO ($3,000/yr assumption) and Enterprise ($100,000/yr assumption), plus potential consultant plans and advanced document processing. Formula: (SMB × $3,000) + (Enterprise × $100,000). Figures are ambitious illustrative assumptions, not achieved customers or revenue.',
    showRevenueTable: true,
  },
  {
    num: '09',
    title: 'Growth & Geographic Expansion Plan',
    body: 'Planned phases: 1) Bangladesh pilot market, 2) National expansion, 3) United States and United Kingdom, 4) Additional international markets including Kenya. Requires adapting to local procurement rules, languages, currencies, privacy rules, and data residency.',
  },
  {
    num: '10',
    title: 'Responsible AI & Governance',
    body: 'Missing facts marked [INFORMATION REQUIRED]. Draft, rejected, and expired evidence excluded from verified support. Readiness never hides unresolved mandatory blockers. Human approval required before any proposal is final.',
  },
  {
    num: '11',
    title: 'Roadmap & Next Milestones',
    body: 'Planned post-demo milestones (not yet implemented): authenticated multi-user cloud backend, native PDF/DOCX parsing pipeline, team notifications, role-based access control, and jurisdiction-specific procurement packs.',
  },
];

function RevenueTable() {
  return (
    <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
          <tr>
            <th className="px-4 py-2.5">Year</th>
            <th className="px-4 py-2.5 text-right">SMB / NGO Customers</th>
            <th className="px-4 py-2.5 text-right">Enterprise Customers</th>
            <th className="px-4 py-2.5 text-right">Illustrative Annual Revenue</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
          {REVENUE_PROJECTIONS.map((row) => (
            <tr key={row.year}>
              <td className="px-4 py-2 font-semibold text-slate-900">Year {row.year}</td>
              <td className="px-4 py-2 text-right text-slate-700">{row.smb.toLocaleString()}</td>
              <td className="px-4 py-2 text-right text-slate-700">{row.ent.toLocaleString()}</td>
              <td className="px-4 py-2 text-right font-bold text-navy-900">{row.revenue}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-slate-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
        Ambitious illustrative modeling assumptions only — not actual revenue, traction, or validated market forecasts.
      </p>
    </div>
  );
}

export function PresentationPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Product Presentation"
        description="Structured narrative overview of BidPilot AI — problem, workflow, engineering design, responsible AI, and illustrative business assumptions."
        actions={
          <Link to="/pitchdeck" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
            Open Slide Deck
          </Link>
        }
      />
      <div className="space-y-5">
        {SLIDES.map((s) => (
          <section key={s.num} className="rounded-xl border border-slate-200 bg-white p-6">
            <p className="font-mono text-xs font-semibold text-teal-700">{s.num}.</p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900">{s.title}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-700">{s.body}</p>
            {s.showRevenueTable && <RevenueTable />}
          </section>
        ))}
      </div>
    </div>
  );
}

export function PitchDeckPage() {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pitch Deck"
        description="Interactive 11-slide visual deck. Use arrow keys or buttons below to navigate."
        actions={
          <Link to="/app" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
            Open Live Workspace
          </Link>
        }
      />

      <div className="flex min-h-[420px] flex-col justify-between rounded-xl border border-slate-200 bg-white p-8 sm:p-12">
        <div>
          <p className="font-mono text-xs font-semibold text-teal-700">
            Slide {slide.num} / {SLIDES.length}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            {slide.title}
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-700">{slide.body}</p>
          {slide.showRevenueTable && <RevenueTable />}
        </div>

        <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-5">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </button>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {index + 1} of {SLIDES.length}
          </span>
          <button
            type="button"
            disabled={index === SLIDES.length - 1}
            onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
            className="inline-flex items-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Quick slide switcher */}
      <div className="flex flex-wrap gap-1.5">
        {SLIDES.map((s, i) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setIndex(i)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              i === index ? 'bg-navy-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {s.num}. {s.title}
          </button>
        ))}
      </div>
    </div>
  );
}
