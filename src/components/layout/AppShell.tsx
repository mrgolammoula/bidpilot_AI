import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  CheckSquare,
  ClipboardCheck,
  FileSearch,
  FileText,
  Gauge,
  GitBranch,
  History,
  LayoutDashboard,
  Menu,
  Scale,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAppData } from '../../context/AppDataContext';
import { Link, useRouter } from '../../lib/router';
import { DisclaimerFooterNote, NoticeBanner } from '../ui/Common';

const WORKSPACE_NAV = [
  { label: 'Overview', to: '/app', icon: LayoutDashboard },
  { label: 'Opportunities', to: '/app/opportunities', icon: Briefcase },
  { label: 'Analyzer', to: '/app/analyzer', icon: FileSearch },
  { label: 'Eligibility', to: '/app/eligibility', icon: ShieldCheck },
  { label: 'Compliance', to: '/app/compliance', icon: ClipboardCheck },
  { label: 'Knowledge Library', to: '/app/knowledge', icon: BookOpen },
  { label: 'Proposals', to: '/app/proposals', icon: FileText },
  { label: 'Readiness', to: '/app/readiness', icon: Gauge },
  { label: 'Tasks', to: '/app/tracker', icon: CheckSquare },
  { label: 'Evaluation', to: '/app/evaluation', icon: Scale },
  { label: 'Traceability', to: '/app/traceability', icon: GitBranch },
  { label: 'Reports', to: '/app/reports', icon: BarChart3 },
  { label: 'Settings', to: '/app/settings', icon: Settings },
];

const DOC_NAV = [
  { label: 'Audit Log', to: '/audit', icon: History },
  { label: 'Admin', to: '/admin', icon: Settings },
  { label: 'Features', to: '/features', icon: Briefcase },
  { label: 'Data & Storage', to: '/data', icon: BookOpen },
  { label: 'Security', to: '/security', icon: ShieldCheck },
  { label: 'Architecture', to: '/architecture', icon: GitBranch },
  { label: 'Presentation', to: '/presentation', icon: BarChart3 },
  { label: 'Pitch Deck', to: '/pitchdeck', icon: FileText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { pathname } = useRouter();
  const { state, selectedOpportunity, setSelectedOpportunityId, storageWarning, aiConfigured } = useAppData();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeNavLabel =
    [...WORKSPACE_NAV, ...DOC_NAV].find((item) => item.to === pathname)?.label ?? 'Workspace';

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <Link to="/" className="font-display text-lg font-bold tracking-tight text-navy-900 whitespace-nowrap shrink-0">
          BidPilot AI
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-xs font-semibold text-slate-400">Workflow</p>
        <nav className="space-y-0.5" aria-label="Workspace navigation">
          {WORKSPACE_NAV.map((item) => {
            const active = pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-navy-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 border-t border-slate-200 pt-4">
          <p className="px-3 pb-2 text-xs font-semibold text-slate-400">Documentation & Admin</p>
          <nav className="space-y-0.5" aria-label="Documentation navigation">
            {DOC_NAV.map((item) => {
              const active = pathname === item.to;
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-slate-200 text-navy-900'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="border-t border-slate-200 p-4 text-xs text-slate-600">
        <p className="font-semibold text-slate-800">{state.organizations[0]?.name}</p>
        <p className="mt-0.5 text-slate-500">
          {state.activeRole} · Browser-local storage
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block lg:sticky lg:top-0 lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[85vw] bg-white shadow-xl">{navContent}</aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
              <Link to="/app" className="hidden hover:text-navy-900 sm:inline whitespace-nowrap shrink-0">
                Workspace
              </Link>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <span className="truncate font-semibold text-slate-900">{activeNavLabel}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            {state.opportunities.length > 0 && (
              <div className="flex items-center gap-2">
                <label htmlFor="active-opportunity-select" className="hidden text-xs font-medium text-slate-500 md:inline">
                  Opportunity
                </label>
                <select
                  id="active-opportunity-select"
                  value={selectedOpportunity?.id ?? ''}
                  onChange={(e) => setSelectedOpportunityId(e.target.value || null)}
                  className="max-w-[180px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-900 sm:max-w-[260px]"
                >
                  {state.opportunities.map((opp) => (
                    <option key={opp.id} value={opp.id}>
                      {opp.title}
                      {opp.status === 'ARCHIVED' ? ' (Archived)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Link
              to="/app/opportunities"
              className="hidden whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-navy-800 sm:inline-flex"
            >
              Opportunities
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {storageWarning && (
            <NoticeBanner tone="warning" title="Browser Storage Notice">
              {storageWarning}
            </NoticeBanner>
          )}
          {aiConfigured === false && pathname !== '/features' && pathname !== '/presentation' && pathname !== '/pitchdeck' && (
            <NoticeBanner tone="info" title="Manual Workflow Mode">
              Live Gemini AI assistance is currently unavailable on the server. All records, deterministic readiness scoring, compliance tracking, proposal editing, and manual workflows remain fully operational.
            </NoticeBanner>
          )}
          {children}
          <div className="pt-4">
            <DisclaimerFooterNote />
          </div>
        </main>
      </div>
    </div>
  );
}
