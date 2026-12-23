import type { RankedIssueReport } from '../lib/schema';
import { formatShortDate, ordinal } from '../lib/utils';

interface OverviewViewProps {
  reports: RankedIssueReport[];
  loading: boolean;
  error: string | null;
  onStartReport: () => void;
  onViewReports: () => void;
}

export function OverviewView({
  reports,
  loading,
  error,
  onStartReport,
  onViewReports,
}: OverviewViewProps) {
  const uniqueAccounts = new Set(reports.map((r) => r.account)).size;
  const repeatAccounts = new Set(
    reports.filter((r) => r.totalForAccount > 1).map((r) => r.account)
  ).size;
  const recent = [...reports]
    .sort((a, b) => b.createdAtMs - a.createdAtMs)
    .slice(0, 5);

  return (
    <div className="w-full max-w-[1040px] mx-auto px-5 sm:px-8 py-12 sm:py-16 text-center">
      <section className="max-w-2xl mx-auto">
        <h1 className="text-[clamp(2.4rem,6vw,4.25rem)] font-extrabold tracking-tight leading-[1.03] text-[var(--ink)] mb-4">
          Issue Tracker
        </h1>
        <p className="text-lg sm:text-xl text-[var(--muted)] leading-relaxed mb-8 max-w-[52ch] mx-auto">
          Log issues only related to Double charges due to Travede Sync
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onStartReport}
            className="px-6 py-3 min-h-[44px] rounded-md bg-[var(--accent)] text-[var(--on-accent)] text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Submit a Report
          </button>
          <button
            type="button"
            onClick={onViewReports}
            className="px-6 py-3 min-h-[44px] rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--surface-muted)] transition-colors cursor-pointer whitespace-nowrap"
          >
            View reports
          </button>
        </div>
      </section>

      <section
        aria-label="Tracker summary"
        className="mt-14 pt-8 border-t border-[var(--line)] grid grid-cols-1 sm:grid-cols-3 gap-8 text-center"
      >
        <div>
          <div className="text-xs text-[var(--muted)] mb-1.5">Total reports logged</div>
          <div className="font-mono tabular-nums text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            {loading ? '—' : reports.length}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--muted)] mb-1.5">Unique accounts</div>
          <div className="font-mono tabular-nums text-3xl sm:text-4xl font-medium text-[var(--ink)]">
            {loading ? '—' : uniqueAccounts}
          </div>
        </div>
        <div>
          <div className="text-xs text-[var(--muted)] mb-1.5">Repeat accounts</div>
          <div
            className={`font-mono tabular-nums text-3xl sm:text-4xl font-medium ${
              !loading && repeatAccounts > 0
                ? 'text-[var(--warn-ink)]'
                : 'text-[var(--ink)]'
            }`}
          >
            {loading ? '—' : repeatAccounts}
          </div>
        </div>
      </section>

      <section className="mt-14 pt-8 border-t border-[var(--line)]">
        <h2 className="text-xl font-extrabold text-[var(--ink)] mb-5 text-center">Recent logs</h2>

        {error && (
          <p role="alert" className="text-sm text-[var(--bad)] font-medium mb-4 text-center">
            {error}
          </p>
        )}

        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-12 rounded-md bg-[var(--surface-muted)] animate-pulse"
              />
            ))}
          </div>
        ) : recent.length === 0 ? (
          <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-6 py-10 text-center">
            <p className="text-sm text-[var(--muted)]">
              No reports yet. Log the first Travede Sync double-charge interaction to start tracking accounts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-[var(--line)] bg-[var(--surface)]">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[var(--line)] text-center text-xs text-[var(--muted)]">
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Customer</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Account no.</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Contact date</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Agent</th>
                  <th className="py-3 px-4 font-semibold whitespace-nowrap">Times logged</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b last:border-b-0 border-[var(--line)] text-center hover:bg-[var(--surface-muted)]/60 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-[var(--ink)] whitespace-nowrap">
                      {r.customer}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[var(--ink)] whitespace-nowrap">
                      {r.account}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[var(--muted)] whitespace-nowrap">
                      {formatShortDate(r.date)}
                    </td>
                    <td className="py-3 px-4 text-[var(--muted)] whitespace-nowrap">
                      {r.agent}
                    </td>
                    <td
                      className={`py-3 px-4 font-mono tabular-nums whitespace-nowrap ${
                        r.occurrence > 1
                          ? 'text-[var(--warn-ink)] font-medium'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {ordinal(r.occurrence)}
                      {r.occurrence > 1 ? ' · Repeat' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
