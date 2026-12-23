export const ISSUE_TYPE = 'travede_double_charge' as const;

export const REPORT_CONSTRAINTS = {
  customerMaxLength: 120,
  accountMinLength: 1,
  accountMaxLength: 6,
  accountPattern: /^[0-9]{1,6}$/,
  accountHashPattern: /^[a-f0-9]{64}$/,
  datePattern: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  agentMaxLength: 120,
  noteMaxLength: 2000,
} as const;

export interface IssueReportRecord {
  id: string;
  customer: string;
  account: string;
  accountHash: string;
  date: string;
  agent: string;
  note: string;
  issueType: typeof ISSUE_TYPE;
  createdAtMs: number;
  createdAtIso: string;
}

export interface RankedIssueReport extends IssueReportRecord {
  occurrence: number;
  totalForAccount: number;
}

export interface NewReportDraft {
  customer: string;
  account: string;
  date: string;
  agent: string;
  note: string;
}

export function normalizeAccount(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, REPORT_CONSTRAINTS.accountMaxLength);
}

export function sanitizeReportDraft(draft: NewReportDraft): NewReportDraft {
  return {
    customer: draft.customer.trim().slice(0, REPORT_CONSTRAINTS.customerMaxLength),
    account: normalizeAccount(draft.account),
    date: draft.date.trim().slice(0, 10),
    agent: draft.agent.trim().slice(0, REPORT_CONSTRAINTS.agentMaxLength),
    note: draft.note.trim().slice(0, REPORT_CONSTRAINTS.noteMaxLength),
  };
}

export function validateReportDraft(draft: NewReportDraft): string | null {
  if (!draft.customer) return 'Enter the customer name.';
  if (draft.customer.length > REPORT_CONSTRAINTS.customerMaxLength) {
    return `Customer name must be ${REPORT_CONSTRAINTS.customerMaxLength} characters or fewer.`;
  }
  if (!REPORT_CONSTRAINTS.accountPattern.test(draft.account)) {
    return 'Enter an account number with 1 to 6 digits.';
  }
  if (!REPORT_CONSTRAINTS.datePattern.test(draft.date)) {
    return 'Select a valid contact date.';
  }
  if (!draft.agent) return 'Enter the agent who handled the interaction.';
  if (draft.agent.length > REPORT_CONSTRAINTS.agentMaxLength) {
    return `Agent name must be ${REPORT_CONSTRAINTS.agentMaxLength} characters or fewer.`;
  }
  if (draft.note.length > REPORT_CONSTRAINTS.noteMaxLength) {
    return `Note must be ${REPORT_CONSTRAINTS.noteMaxLength} characters or fewer.`;
  }
  return null;
}
