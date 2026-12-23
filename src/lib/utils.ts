import type { IssueReportRecord, RankedIssueReport } from './schema';

export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 > 10 && mod100 < 14) return `${n}th`;
  const suffixes = ['th', 'st', 'nd', 'rd'];
  return `${n}${suffixes[n % 10] || 'th'}`;
}

export function localTodayIso(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 10);
}

export async function sha256Hex(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function formatSubmittedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(ymd: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return ymd;
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function rankReports(records: IssueReportRecord[]): RankedIssueReport[] {
  const chronological = [...records].sort((a, b) => {
    if (a.createdAtMs !== b.createdAtMs) return a.createdAtMs - b.createdAtMs;
    return a.id.localeCompare(b.id);
  });

  const totals = new Map<string, number>();
  for (const r of chronological) {
    totals.set(r.account, (totals.get(r.account) || 0) + 1);
  }

  const running = new Map<string, number>();
  return chronological.map((r) => {
    const occurrence = (running.get(r.account) || 0) + 1;
    running.set(r.account, occurrence);
    return {
      ...r,
      occurrence,
      totalForAccount: totals.get(r.account) || 1,
    };
  });
}

function escapeCsvCell(value: unknown): string {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  return `"${s.replace(/"/g, '""')}"`;
}

function formatCsvAccount(account: string): string {
  return /^\d+$/.test(account) ? `="${account}"` : escapeCsvCell(account);
}

export function downloadReportsCsv(reports: RankedIssueReport[], filenameSuffix?: string): void {
  const ordered = [...reports].sort((a, b) => {
    if (a.createdAtMs !== b.createdAtMs) return a.createdAtMs - b.createdAtMs;
    return a.id.localeCompare(b.id);
  });

  const header =
    'Customer,Account number,Contact date,Agent,Occurrence,Submitted (UTC),Note';
  const rows = ordered.map((r) =>
    [
      escapeCsvCell(r.customer),
      formatCsvAccount(r.account),
      escapeCsvCell(r.date),
      escapeCsvCell(r.agent),
      r.occurrence,
      escapeCsvCell(r.createdAtIso),
      escapeCsvCell(r.note),
    ].join(',')
  );

  const csvContent = '\ufeff' + [header, ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const suffix = filenameSuffix ? `-${filenameSuffix}` : '';
  link.href = url;
  link.download = `tracked-accounts-${localTodayIso()}${suffix}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
