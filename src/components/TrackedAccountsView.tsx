import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  RotateCw,
  Search,
} from 'lucide-react';
import type { RankedIssueReport } from '../lib/schema';
import { downloadReportsCsv, formatSubmittedAt, ordinal } from '../lib/utils';

type SortKey = 'customer' | 'account' | 'date' | 'agent' | 'occurrence' | 'createdAtMs';
type SortDir = 'asc' | 'desc';
type FilterMode = 'all' | 'repeat';

interface TrackedAccountsViewProps {
  reports: RankedIssueReport[];
  loading: boolean;
  truncated: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function TrackedAccountsView({
  reports,
  loading,
  truncated,
  error,
  onRefresh,
}: TrackedAccountsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortKey, setSortKey] = useState<SortKey>('createdAtMs');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [expandedNoteId, setExpandedNoteId] = useState<string | null>(null);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'createdAtMs' || key === 'occurrence' || key === 'date' ? 'desc' : 'asc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = reports.filter((r) => {
      if (filterMode === 'repeat' && r.totalForAccount < 2) return false;
      if (!q) return true;
      return (
        r.customer.toLowerCase().includes(q) ||
        r.account.toLowerCase().includes(q) ||
        r.agent.toLowerCase().includes(q) ||
        r.note.toLowerCase().includes(q) ||
        r.date.includes(q)
      );
    });

    const mult = sortDir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortKey === 'createdAtMs') return (a.createdAtMs - b.createdAtMs) * mult;
      if (sortKey === 'occurrence') {
        if (a.occurrence !== b.occurrence) return (a.occurrence - b.occurrence) * mult;
        return (a.createdAtMs - b.createdAtMs) * mult;
      }
      if (sortKey === 'account') {
        return a.account.localeCompare(b.account, undefined, { numeric: true }) * mult;
      }
      return a[sortKey].localeCompare(b[sortKey]) * mult;
    });
  }, [reports, searchQuery, filterMode, sortKey, sortDir]);

  const repeatCount = useMemo(
    () => new Set(reports.filter((r) => r.totalForAccount > 1).map((r) => r.account)).size,
    [reports]
  );

  const isFiltered = searchQuery.trim().length > 0 || filterMode !== 'all';

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-40" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
    );
  };

  return (
    <div className="w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-10 sm:py-12 text-center">
      <div className="mb-7">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink)] mb-1.5">
          Tracked accounts
        </h1>
        <p className="text-sm text-[var(--muted)] tabular-nums mb-5">
          {loading
            ? 'Loading reports…'
            : `${reports.length} ${reports.length === 1 ? 'report' : 'reports'} · ${repeatCount} repeat ${repeatCount === 1 ? 'account' : 'accounts'}`}
          {truncated ? ' · Showing latest 500 records' : ''}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--surface-muted)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Refresh
          </button>
          <button
            type="button"
            disabled={loading || filteredAndSorted.length === 0}
            onClick={() =>
              downloadReportsCsv(filteredAndSorted, isFiltered ? 'filtered' : undefined)
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-md bg-[var(--accent)] text-[var(--on-accent)] text-sm font-semibold hover:bg-[var(--accent-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {isFiltered ? 'Export filtered CSV' : 'Download CSV'}
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
        <div className="relative w-full max-w-md">
          <Search
            className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer, account no., agent, or note"
            aria-label="Search tracked accounts"
            className="w-full pl-10 pr-4 py-2 min-h-[40px] rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] placeholder:text-[var(--muted)]/70 text-sm text-center"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter reports"
          className="inline-flex items-center gap-1 p-1 rounded-md bg-[var(--surface-muted)] border border-[var(--line)] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'all'}
            onClick={() => setFilterMode('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filterMode === 'all'
                ? 'bg-[var(--surface)] text-[var(--ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            All reports
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filterMode === 'repeat'}
            onClick={() => setFilterMode('repeat')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filterMode === 'repeat'
                ? 'bg-[var(--surface)] text-[var(--ink)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            Repeat accounts
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-[var(--bad)] font-medium mb-4 text-center">
          {error}
        </p>
      )}

      {loading ? (
        <div
          className="rounded-lg border border-[var(--line)] bg-[var(--surface)] overflow-hidden"
          aria-busy="true"
        >
          <div className="h-11 border-b border-[var(--line)] bg-[var(--surface-muted)]" />
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-12 border-b last:border-b-0 border-[var(--line)] px-4 flex items-center justify-center gap-4"
            >
              <div className="h-3.5 w-32 rounded bg-[var(--surface-muted)] animate-pulse" />
              <div className="h-3.5 w-16 rounded bg-[var(--surface-muted)] animate-pulse" />
              <div className="h-3.5 w-24 rounded bg-[var(--surface-muted)] animate-pulse" />
              <div className="h-3.5 w-28 rounded bg-[var(--surface-muted)] animate-pulse" />
              <div className="h-3.5 w-12 rounded bg-[var(--surface-muted)] animate-pulse" />
            </div>
          ))}
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-6 py-14 text-center">
          <p className={`text-sm text-[var(--muted)] ${reports.length > 0 ? 'mb-5' : ''}`}>
            {reports.length === 0
              ? 'No reports yet.'
              : 'No reports match your current search or filter.'}
          </p>
          {reports.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFilterMode('all');
              }}
              className="px-5 py-2.5 min-h-[42px] rounded-md border border-[var(--line)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--surface-muted)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--line)] bg-[var(--surface-muted)]/55 text-center text-xs text-[var(--muted)]">
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('customer')}
                    className="inline-flex items-center justify-center gap-1 hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Customer {renderSortIcon('customer')}
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('account')}
                    className="inline-flex items-center justify-center gap-1 hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Account no. {renderSortIcon('account')}
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('date')}
                    className="inline-flex items-center justify-center gap-1 hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Contact date {renderSortIcon('date')}
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('agent')}
                    className="inline-flex items-center justify-center gap-1 hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Agent {renderSortIcon('agent')}
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('occurrence')}
                    className="inline-flex items-center justify-center gap-1 hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Times logged {renderSortIcon('occurrence')}
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => toggleSort('createdAtMs')}
                    className="inline-flex items-center justify-center gap-1 hover:text-[var(--ink)] cursor-pointer whitespace-nowrap"
                  >
                    Submitted {renderSortIcon('createdAtMs')}
                  </button>
                </th>
                <th className="py-3 px-4 font-semibold min-w-[240px]">Note</th>
              </tr>
            </thead>
            <tbody>
              {filteredAndSorted.map((r) => {
                const isExpanded = expandedNoteId === r.id;
                const longNote = r.note.length > 96;

                return (
                  <tr
                    key={r.id}
                    className="border-b last:border-b-0 border-[var(--line)] align-top text-center hover:bg-[var(--surface-muted)]/45 transition-colors"
                  >
                    <td className="py-3 px-4 font-medium text-[var(--ink)] whitespace-nowrap">
                      {r.customer}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[var(--ink)] whitespace-nowrap">
                      {r.account}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-[var(--muted)] whitespace-nowrap">
                      {r.date}
                    </td>
                    <td className="py-3 px-4 text-[var(--ink)] whitespace-nowrap">{r.agent}</td>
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
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-[var(--muted)] whitespace-nowrap">
                      {formatSubmittedAt(r.createdAtIso)}
                    </td>
                    <td className="py-3 px-4 text-[var(--muted)] min-w-[240px] max-w-[380px] whitespace-pre-wrap break-words text-center">
                      {r.note ? (
                        <div>
                          <span className={!isExpanded && longNote ? 'line-clamp-2' : undefined}>
                            {r.note}
                          </span>
                          {longNote && (
                            <button
                              type="button"
                              onClick={() => setExpandedNoteId(isExpanded ? null : r.id)}
                              className="block mx-auto text-xs font-semibold text-[var(--accent)] hover:underline mt-1 cursor-pointer"
                            >
                              {isExpanded ? 'Show less' : 'Show more'}
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="opacity-50">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
