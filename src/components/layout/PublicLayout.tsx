import React from 'react';
import { Link } from '../../lib/router';
import { DisclaimerFooterNote } from '../ui/Common';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-navy-900 whitespace-nowrap shrink-0">
            BidPilot AI
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex" aria-label="Primary navigation">
            <Link to="/features" className="whitespace-nowrap shrink-0 hover:text-navy-900 hover:underline underline-offset-4">
              Features
            </Link>
            <Link to="/architecture" className="whitespace-nowrap shrink-0 hover:text-navy-900 hover:underline underline-offset-4">
              Architecture
            </Link>
            <Link to="/security" className="whitespace-nowrap shrink-0 hover:text-navy-900 hover:underline underline-offset-4">
              Security
            </Link>
            <Link to="/pitchdeck" className="whitespace-nowrap shrink-0 hover:text-navy-900 hover:underline underline-offset-4">
              Pitch Deck
            </Link>
          </nav>

          <div className="flex shrink-0 items-center">
            <Link
              to="/app"
              className="whitespace-nowrap shrink-0 rounded-lg bg-navy-900 px-4 py-2 text-xs font-medium text-white hover:bg-navy-800 transition-colors"
            >
              Open Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="mx-auto max-w-[1200px] space-y-6 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <p className="font-display text-base font-bold text-navy-900">BidPilot AI</p>
              <p className="mt-1 text-xs text-slate-600">From complex opportunities to confident proposals.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
              <Link to="/features" className="hover:text-navy-900">Features</Link>
              <Link to="/presentation" className="hover:text-navy-900">Presentation</Link>
              <Link to="/pitchdeck" className="hover:text-navy-900">Pitch Deck</Link>
              <Link to="/data" className="hover:text-navy-900">Data & Storage</Link>
              <Link to="/security" className="hover:text-navy-900">Security</Link>
              <Link to="/audit" className="hover:text-navy-900">Audit Log</Link>
              <Link to="/demo-user" className="hover:text-navy-900">Demo User</Link>
              <Link to="/demo-admin" className="hover:text-navy-900">Demo Admin</Link>
            </div>
          </div>
          <DisclaimerFooterNote />
        </div>
      </footer>
    </div>
  );
}
