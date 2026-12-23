import { useCallback, useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OverviewView } from './components/OverviewView';
import { ReportDoneView } from './components/ReportDoneView';
import { ReportFormView } from './components/ReportFormView';
import { TrackedAccountsView } from './components/TrackedAccountsView';
import { extractUserErrorMessage } from './lib/firebase';
import { listReports } from './lib/reports';
import type { IssueReportRecord } from './lib/schema';
import { rankReports } from './lib/utils';

type View = 'home' | 'report' | 'done' | 'accounts';
type Theme = 'light' | 'dark';

const AGENT_STORAGE_KEY = 'issue-tracker-agent-name';

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem('issue-tracker-theme');
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getSavedAgentName(): string {
  if (typeof window === 'undefined') return '';
  return window.localStorage.getItem(AGENT_STORAGE_KEY) || '';
}

function IssueTrackerShell() {
  const [view, setView] = useState<View>('home');
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [defaultAgent, setDefaultAgent] = useState<string>(getSavedAgentName);

  const [rawReports, setRawReports] = useState<IssueReportRecord[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loadingReports, setLoadingReports] = useState(true);
  const [reportsError, setReportsError] = useState<string | null>(null);

  const [lastSubmitted, setLastSubmitted] = useState<{
    record: IssueReportRecord;
    occurrence: number;
  } | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('issue-tracker-theme', theme);
  }, [theme]);

  const loadReports = useCallback(async () => {
    setLoadingReports(true);
    setReportsError(null);
    try {
      const result = await listReports();
      setRawReports(result.records);
      setTruncated(result.truncated);
    } catch (error) {
      setReportsError(
        extractUserErrorMessage(error, 'Reports could not be loaded. Try again.')
      );
    } finally {
      setLoadingReports(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  const rankedReports = useMemo(() => rankReports(rawReports), [rawReports]);

  const handleOpenAccounts = () => {
    setView('accounts');
    void loadReports();
  };

  const handleSubmitted = (record: IssueReportRecord, occurrence: number) => {
    window.localStorage.setItem(AGENT_STORAGE_KEY, record.agent);
    setDefaultAgent(record.agent);
    setLastSubmitted({ record, occurrence });
    setRawReports((prev) => [record, ...prev]);
    setView('done');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)]">
      <header className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('home')}
            className="font-[family-name:var(--font-display)] text-lg font-extrabold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Issue Tracker
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden sm:flex items-center gap-6 text-sm font-medium text-[var(--muted)]"
          >
            <button
              type="button"
              onClick={() => setView('home')}
              className={`hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'home'
                  ? 'text-[var(--ink)] underline underline-offset-8 decoration-[var(--accent)] decoration-2'
                  : ''
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={handleOpenAccounts}
              className={`hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                view === 'accounts'
                  ? 'text-[var(--ink)] underline underline-offset-8 decoration-[var(--accent)] decoration-2'
                  : ''
              }`}
            >
              Tracked Accounts
            </button>
          </nav>

          <div className="shrink-0 min-w-[1px]">
            {view === 'accounts' && (
              <button
                type="button"
                onClick={() => setView('report')}
                className="px-4 py-2 min-h-[38px] rounded-md bg-[var(--accent)] text-[var(--on-accent)] text-xs sm:text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Submit Report
              </button>
            )}
          </div>
        </div>

        <nav
          aria-label="Mobile navigation"
          className="sm:hidden border-t border-[var(--line)] px-5 flex items-center gap-5 overflow-x-auto h-11 text-xs font-semibold text-[var(--muted)]"
        >
          <button
            type="button"
            onClick={() => setView('home')}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${view === 'home' ? 'text-[var(--ink)]' : ''}`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={handleOpenAccounts}
            className={`whitespace-nowrap shrink-0 cursor-pointer ${view === 'accounts' ? 'text-[var(--ink)]' : ''}`}
          >
            Tracked Accounts
          </button>
        </nav>
      </header>

      <main className="flex-1 flex flex-col justify-center">
        {view === 'home' && (
          <OverviewView
            reports={rankedReports}
            loading={loadingReports}
            error={reportsError}
            onStartReport={() => setView('report')}
            onViewReports={handleOpenAccounts}
          />
        )}

        {view === 'report' && (
          <ReportFormView
            defaultAgentName={defaultAgent}
            onSubmitted={handleSubmitted}
            onCancel={() => setView('home')}
          />
        )}

        {view === 'done' && lastSubmitted && (
          <ReportDoneView
            record={lastSubmitted.record}
            occurrence={lastSubmitted.occurrence}
            onSubmitAnother={() => setView('report')}
            onViewReports={handleOpenAccounts}
          />
        )}

        {view === 'accounts' && (
          <TrackedAccountsView
            reports={rankedReports}
            loading={loadingReports}
            truncated={truncated}
            error={reportsError}
            onRefresh={() => void loadReports()}
          />
        )}
      </main>

      <footer className="border-t border-[var(--line)] bg-[var(--surface)]/70">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 py-4 flex flex-wrap items-center justify-center gap-6 text-xs text-[var(--muted)] text-center">
          <span>Travede Sync double-charge tracker</span>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--ink)] hover:text-[var(--accent)] transition-colors cursor-pointer whitespace-nowrap"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                Light
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                Dark
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <IssueTrackerShell />
    </ErrorBoundary>
  );
}
