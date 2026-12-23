import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import type { IssueReportRecord } from '../lib/schema';
import { formatShortDate, ordinal } from '../lib/utils';

interface DuplicateDialogProps {
  open: boolean;
  nextOccurrence: number;
  priorReports: IssueReportRecord[];
  onConfirm: () => void;
  onCancel: () => void;
}

export function DuplicateDialog({
  open,
  nextOccurrence,
  priorReports,
  onConfirm,
  onCancel,
}: DuplicateDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const latest = priorReports.length > 0 ? priorReports[priorReports.length - 1] : null;

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      aria-labelledby="dup-dialog-title"
      className="m-auto w-[min(92vw,460px)] rounded-lg border border-[var(--warn-border)] bg-[var(--surface)] text-[var(--ink)] p-6 backdrop:bg-black/50"
    >
      <div className="flex flex-col items-center text-center">
        <div className="w-11 h-11 rounded-full bg-[var(--warn-bg)] border border-[var(--warn-border)] flex items-center justify-center mb-4">
          <AlertTriangle className="w-5 h-5 text-[var(--warn-ink)]" aria-hidden="true" />
        </div>
        <h2 id="dup-dialog-title" className="text-xl font-extrabold leading-tight mb-2">
          This is the {ordinal(nextOccurrence)} time this account has been logged
        </h2>
        <p className="text-sm text-[var(--muted)] leading-relaxed mb-5">
          This account is already on the tracker. Submit to log it again.
        </p>

        {latest && (
          <div className="w-full rounded-md bg-[var(--surface-muted)] border border-[var(--line)] px-4 py-3 mb-6 text-left text-xs text-[var(--muted)] space-y-1">
            <div className="font-semibold text-[var(--ink)]">Most recent prior log</div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 tabular-nums">
              <span>{latest.customer}</span>
              <span aria-hidden="true">·</span>
              <span>Account {latest.account}</span>
              <span aria-hidden="true">·</span>
              <span>{formatShortDate(latest.date)}</span>
              <span aria-hidden="true">·</span>
              <span>Agent: {latest.agent}</span>
            </div>
            {latest.note && (
              <p className="text-[var(--muted)] line-clamp-2 pt-1">{latest.note}</p>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 w-full">
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2.5 min-h-[42px] rounded-md bg-[var(--accent)] text-[var(--on-accent)] text-sm font-semibold hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Submit report
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 min-h-[42px] rounded-md border border-[var(--line)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--surface-muted)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Go back
          </button>
        </div>
      </div>
    </dialog>
  );
}
