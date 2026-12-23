import {
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  doc,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ISSUE_TYPE,
  REPORT_CONSTRAINTS,
  sanitizeReportDraft,
  type IssueReportRecord,
  type NewReportDraft,
} from './schema';
import { sha256Hex } from './utils';

const REPORTS_COLLECTION = 'reports';
export const MAX_REPORTS_FETCH = 500;

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'object' && value !== null && 'toMillis' in value) {
    const fn = (value as { toMillis?: () => number }).toMillis;
    if (typeof fn === 'function') return fn();
  }
  return Date.now();
}

function mapReportDoc(id: string, data: Record<string, unknown>): IssueReportRecord {
  const createdAtMs = toMillis(data.createdAt);
  return {
    id,
    customer: String(data.customer ?? ''),
    account: String(data.account ?? ''),
    accountHash: String(data.accountHash ?? ''),
    date: String(data.date ?? ''),
    agent: String(data.agent ?? ''),
    note: String(data.note ?? ''),
    issueType: ISSUE_TYPE,
    createdAtMs,
    createdAtIso: new Date(createdAtMs).toISOString(),
  };
}

export async function listReports(): Promise<{
  records: IssueReportRecord[];
  truncated: boolean;
}> {
  try {
    const q = query(
      collection(db, REPORTS_COLLECTION),
      where('issueType', '==', ISSUE_TYPE),
      limit(MAX_REPORTS_FETCH)
    );
    const snap = await getDocs(q);
    const records = snap.docs
      .map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    return { records, truncated: snap.docs.length >= MAX_REPORTS_FETCH };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, REPORTS_COLLECTION);
  }
}

export async function findReportsByAccount(rawAccount: string): Promise<IssueReportRecord[]> {
  const account = rawAccount.replace(/\D/g, '').slice(0, REPORT_CONSTRAINTS.accountMaxLength);
  if (!REPORT_CONSTRAINTS.accountPattern.test(account)) return [];

  try {
    const q = query(
      collection(db, REPORTS_COLLECTION),
      where('issueType', '==', ISSUE_TYPE),
      where('account', '==', account),
      limit(200)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapReportDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, REPORTS_COLLECTION);
  }
}

export async function submitReport(draft: NewReportDraft): Promise<{
  id: string;
  record: IssueReportRecord;
}> {
  const clean = sanitizeReportDraft(draft);
  const accountHash = await sha256Hex(clean.account);
  const id = crypto.randomUUID();
  const path = `${REPORTS_COLLECTION}/${id}`;

  try {
    await setDoc(doc(db, REPORTS_COLLECTION, id), {
      customer: clean.customer,
      account: clean.account,
      accountHash,
      date: clean.date,
      agent: clean.agent,
      note: clean.note,
      issueType: ISSUE_TYPE,
      createdAt: serverTimestamp(),
    });
    const nowMs = Date.now();
    return {
      id,
      record: {
        id,
        customer: clean.customer,
        account: clean.account,
        accountHash,
        date: clean.date,
        agent: clean.agent,
        note: clean.note,
        issueType: ISSUE_TYPE,
        createdAtMs: nowMs,
        createdAtIso: new Date(nowMs).toISOString(),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
