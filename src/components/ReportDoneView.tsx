import { CheckCircle2 } from 'lucide-react';
import type { IssueReportRecord } from '../lib/schema';
import { formatShortDate, ordinal } from '../lib/utils';

interface ReportDoneViewProps {
  record: IssueReportRecord;
  occurrence: number;
  onSubmitAnother: () => void;
  onViewReports: () => void;
}

export function ReportDoneView({
  record,
  occurrence,
  onSubmitAnother,
  onViewReports,
}: ReportDoneViewProps) {
  const headlineNote =
    occurrence > 1
      ? `Logged as the ${ordinal(occurrence)} report for this account.`
      : 'This is the first report for this account.';

  return (
    <div className="w-full max-w-[600px] mx-auto px-5 sm:px-8 py-14 sm:py-20">
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-[var(--surface-muted)] border border-[var(--line)] flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-6 h-6 text-[var(--accent)]" aria-hidden="true" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--ink)] mb-2">
          Report submitted
        </h1>
        <p className="text-base text-[var(--muted)] mb-7">{headlineNote}</p>

        <dl className="text-left border-t border-b border-[var(--line)] py-4 mb-7 space-y-2.5 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--muted)] shrink-0">Customer</dt>
            <dd className="font-medium text-[var(--ink)] text-right">{record.customer}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--muted)] shrink-0">Account no.</dt>
            <dd className="font-mono tabular-nums text-[var(--ink)] text-right">
              {record.account}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--muted)] shrink-0">Contact date</dt>
            <dd className="font-mono tabular-nums text-[var(--ink)] text-right">
              {formatShortDate(record.date)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-[var(--muted)] shrink-0">Agent</dt>
            <dd className="text-[var(--ink)] text-right">{record.agent}</dd>
          </div>
          {record.note && (
            <div className="pt-2 border-t border-[var(--line)]/70">
              <dt className="text-[var(--muted)] text-xs mb-1">Note</dt>
              <dd className="text-[var(--ink)] whitespace-pre-wrap break-words leading-relaxed">
                {record.note}
              </dd>
            </div>
          )}
        </dl>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onSubmitAnother}
            className="px-5 py-2.5 min-h-[42px] rounded-md bg-[var(--accent)] text-[var(--on-accent)] text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Submit another report
          </button>
          <button
            type="button"
            onClick={onViewReports}
            className="px-5 py-2.5 min-h-[42px] rounded-md border border-[var(--line)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--surface-muted)] transition-colors cursor-pointer whitespace-nowrap"
          >
            View reports
          </button>
        </div>
      </div>
    </div>
  );
}
