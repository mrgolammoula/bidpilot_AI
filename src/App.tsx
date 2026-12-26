import type React from 'react';
import { AppShell } from './components/layout/AppShell';
import { PublicLayout } from './components/layout/PublicLayout';
import { AppDataProvider } from './context/AppDataContext';
import { Link, RouterProvider, useRouter } from './lib/router';
import { AdminPage } from './pages/AdminPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { AuditPage } from './pages/AuditPage';
import { CompliancePage } from './pages/CompliancePage';
import { DashboardPage } from './pages/DashboardPage';
import {
  ArchitecturePage,
  DataStoragePage,
  DemoAdminPage,
  DemoUserPage,
  FeaturesPage,
  SecurityPage,
} from './pages/DocumentationPages';
import { EligibilityPage } from './pages/EligibilityPage';
import { EvaluationPage } from './pages/EvaluationPage';
import { KnowledgeLibraryPage } from './pages/KnowledgeLibraryPage';
import { LandingPage } from './pages/LandingPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { PitchDeckPage, PresentationPage } from './pages/PresentationPages';
import { ProposalsPage } from './pages/ProposalsPage';
import { ReadinessPage } from './pages/ReadinessPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TraceabilityPage } from './pages/TraceabilityPage';
import { TrackerPage } from './pages/TrackerPage';

function AppRoutes() {
  const { pathname } = useRouter();

  if (pathname === '/') {
    return <LandingPage />;
  }

  // Public documentation routes wrapped in AppShell for easy cross-navigation with workspace,
  // or cleanly rendered inside PublicLayout when coming from marketing nav.
  const wrapApp = (node: React.ReactNode) => <AppShell>{node}</AppShell>;
  const wrapPublic = (node: React.ReactNode) => (
    <PublicLayout>
      <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 lg:px-8">{node}</div>
    </PublicLayout>
  );

  switch (pathname) {
    case '/app':
      return wrapApp(<DashboardPage />);
    case '/app/opportunities':
      return wrapApp(<OpportunitiesPage />);
    case '/app/analyzer':
      return wrapApp(<AnalyzerPage />);
    case '/app/eligibility':
      return wrapApp(<EligibilityPage />);
    case '/app/compliance':
      return wrapApp(<CompliancePage />);
    case '/app/knowledge':
      return wrapApp(<KnowledgeLibraryPage />);
    case '/app/proposals':
      return wrapApp(<ProposalsPage />);
    case '/app/readiness':
      return wrapApp(<ReadinessPage />);
    case '/app/tracker':
      return wrapApp(<TrackerPage />);
    case '/app/evaluation':
      return wrapApp(<EvaluationPage />);
    case '/app/traceability':
      return wrapApp(<TraceabilityPage />);
    case '/app/reports':
      return wrapApp(<ReportsPage />);
    case '/app/settings':
      return wrapApp(<SettingsPage />);
    case '/audit':
      return wrapApp(<AuditPage />);
    case '/admin':
      return wrapApp(<AdminPage />);
    case '/features':
      return wrapPublic(<FeaturesPage />);
    case '/demo-user':
      return wrapPublic(<DemoUserPage />);
    case '/demo-admin':
      return wrapPublic(<DemoAdminPage />);
    case '/data':
      return wrapPublic(<DataStoragePage />);
    case '/security':
      return wrapPublic(<SecurityPage />);
    case '/architecture':
      return wrapPublic(<ArchitecturePage />);
    case '/presentation':
      return wrapPublic(<PresentationPage />);
    case '/pitchdeck':
      return wrapPublic(<PitchDeckPage />);
    default:
      return wrapPublic(
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">Page Not Found</h1>
          <p className="mt-2 text-sm text-slate-600">
            The requested route <code className="font-mono text-xs">{pathname}</code> does not exist.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
              Home
            </Link>
            <Link to="/app" className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800">
              Open Workspace
            </Link>
          </div>
        </div>,
      );
  }
}

export default function App() {
  return (
    <RouterProvider>
      <AppDataProvider>
        <AppRoutes />
      </AppDataProvider>
    </RouterProvider>
  );
}
