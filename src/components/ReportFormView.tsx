import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle } from 'lucide-react';
import { extractUserErrorMessage } from '../lib/firebase';
import { findReportsByAccount, submitReport } from '../lib/reports';
import {
  REPORT_CONSTRAINTS,
  normalizeAccount,
  sanitizeReportDraft,
  validateReportDraft,
  type IssueReportRecord,
} from '../lib/schema';
import { formatShortDate, localTodayIso, ordinal } from '../lib/utils';
import { DuplicateDialog } from './ConfirmDialog';

interface ReportFormViewProps {
  defaultAgentName: string;
  onSubmitted: (record: IssueReportRecord, occurrence: number) => void;
  onCancel: () => void;
}

export function ReportFormView({
  defaultAgentName,
  onSubmitted,
  onCancel,
}: ReportFormViewProps) {
  const [customer, setCustomer] = useState('');
  const [account, setAccount] = useState('');
  const [date, setDate] = useState(localTodayIso);
  const [agent, setAgent] = useState(defaultAgentName);
  const [note, setNote] = useState('');

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [previewMatches, setPreviewMatches] = useState<IssueReportRecord[]>([]);
  const [checkingPreview, setCheckingPreview] = useState(false);

  const [pendingDuplicate, setPendingDuplicate] = useState<{
    nextOccurrence: number;
    priorReports: IssueReportRecord[];
  } | null>(null);

  useEffect(() => {
    const cleanAccount = normalizeAccount(account);
    if (!cleanAccount) {
      setPreviewMatches([]);
      setCheckingPreview(false);
      return;
    }

    let cancelled = false;
    setCheckingPreview(true);
    const timer = window.setTimeout(async () => {
      try {
        const matches = await findReportsByAccount(cleanAccount);
        if (!cancelled) {
          setPreviewMatches(matches);
        }
      } catch {
        if (!cancelled) {
          setPreviewMatches([]);
        }
      } finally {
        if (!cancelled) {
          setCheckingPreview(false);
        }
      }
    }, 320);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [account]);

  const performSave = async (occurrence: number) => {
    const draft = sanitizeReportDraft({ customer, account, date, agent, note });
    setSubmitting(true);
    setFormError(null);
    try {
      const { record } = await submitReport(draft);
      setPendingDuplicate(null);
      onSubmitted(record, occurrence);
    } catch (error) {
      setPendingDuplicate(null);
      setFormError(
        extractUserErrorMessage(
          error,
          'The report was not saved. Check your connection and try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const draft = sanitizeReportDraft({ customer, account, date, agent, note });
    const validationError = validateReportDraft(draft);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const priorReports = await findReportsByAccount(draft.account);
      const nextOccurrence = priorReports.length + 1;
      if (nextOccurrence > 1) {
        setSubmitting(false);
        setPendingDuplicate({ nextOccurrence, priorReports });
        return;
      }
      await performSave(1);
    } catch (error) {
      setSubmitting(false);
      setFormError(
        extractUserErrorMessage(
          error,
          'The report was not saved. Check your connection and try again.'
        )
      );
    }
  };

  const latestPreview =
    previewMatches.length > 0 ? previewMatches[previewMatches.length - 1] : null;

  return (
    <div className="w-full max-w-[680px] mx-auto px-5 sm:px-8 py-10 sm:py-14 text-center">
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink)] mb-2">
          Submit a Report
        </h1>
        <p className="text-sm sm:text-base text-[var(--muted)]">
          Log issues only related to Double charges due to Travede Sync
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 space-y-5 text-center"
      >
        <label className="block">
          <span className="text-sm font-semibold text-[var(--ink)] block mb-1.5">
            Customer name
          </span>
          <input
            type="text"
            name="customer"
            value={customer}
            onChange={(e) => setCustomer(e.target.value)}
            required
            maxLength={REPORT_CONSTRAINTS.customerMaxLength}
            placeholder="Jane Rivera"
            autoComplete="off"
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)]/60 text-sm sm:text-base text-center"
          />
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <label className="block">
            <span className="text-sm font-semibold text-[var(--ink)] block mb-1.5">
              Account number
            </span>
            <input
              type="text"
              name="account"
              value={account}
              onChange={(e) => setAccount(normalizeAccount(e.target.value))}
              required
              inputMode="numeric"
              pattern="[0-9]{1,6}"
              title="Up to 6 digits"
              placeholder="123456"
              autoComplete="off"
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)]/60 font-mono tabular-nums text-sm sm:text-base text-center"
            />
            <span className="block text-xs text-[var(--muted)] mt-1.5">
              Digits only, up to 6 characters.
            </span>
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-[var(--ink)] block mb-1.5">
              Contact date
            </span>
            <input
              type="date"
              name="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] font-mono tabular-nums text-sm sm:text-base text-center"
            />
          </label>
        </div>

        {account && !checkingPreview && previewMatches.length > 0 && latestPreview && (
          <div
            role="status"
            className="rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] px-4 py-3 text-sm text-[var(--warn-ink)] flex flex-col items-center gap-1 text-center"
          >
            <div className="inline-flex items-center gap-2 font-semibold">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Account {account} already has {previewMatches.length}{' '}
              {previewMatches.length === 1 ? 'report' : 'reports'}
            </div>
            <div className="text-xs opacity-90 tabular-nums">
              Last logged {formatShortDate(latestPreview.date)} by {latestPreview.agent} (
              {latestPreview.customer}). Submitting will log the{' '}
              {ordinal(previewMatches.length + 1)} entry.
            </div>
          </div>
        )}

        <label className="block">
          <span className="text-sm font-semibold text-[var(--ink)] block mb-1.5">
            Agent who handled the interaction
          </span>
          <input
            type="text"
            name="agent"
            value={agent}
            onChange={(e) => setAgent(e.target.value)}
            required
            maxLength={REPORT_CONSTRAINTS.agentMaxLength}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 min-h-[44px] rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)]/60 text-sm sm:text-base text-center"
          />
        </label>

        <label className="block">
          <span className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
            Note about the interaction (optional)
          </span>
          <textarea
            name="note"
            rows={4}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={REPORT_CONSTRAINTS.noteMaxLength}
            placeholder="Include invoice numbers, refund status, or helpful details."
            className="w-full px-3.5 py-2.5 rounded-md border border-[var(--line)] bg-[var(--bg)] text-[var(--ink)] placeholder:text-[var(--muted)]/60 text-sm sm:text-base text-center resize-y"
          />
          <span className="block text-xs text-[var(--muted)] font-mono tabular-nums mt-1.5">
            {note.length}/{REPORT_CONSTRAINTS.noteMaxLength}
          </span>
        </label>

        {formError && (
          <p role="alert" className="text-sm text-[var(--bad)] font-medium text-center">
            {formError}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 min-h-[44px] rounded-md bg-[var(--accent)] text-[var(--on-accent)] text-sm font-semibold hover:bg-[var(--accent-hover)] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            {submitting ? 'Checking & saving…' : 'Submit report'}
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onCancel}
            className="px-5 py-2.5 min-h-[44px] rounded-md border border-[var(--line)] text-[var(--ink)] text-sm font-semibold hover:bg-[var(--surface-muted)] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            Back
          </button>
        </div>
      </form>

      <DuplicateDialog
        open={pendingDuplicate !== null}
        nextOccurrence={pendingDuplicate?.nextOccurrence ?? 2}
        priorReports={pendingDuplicate?.priorReports ?? []}
        onConfirm={() => {
          if (pendingDuplicate) {
            void performSave(pendingDuplicate.nextOccurrence);
          }
        }}
        onCancel={() => setPendingDuplicate(null)}
      />
    </div>
  );
}
