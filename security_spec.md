# Issue Tracker Security Specification (Public Mode)

## Access Model
The user explicitly requested a **public tracker with no login required**. Anyone with the link can view logged reports, check duplicate accounts, submit new reports, and export CSV files.

Because there is no authentication, `/reports/{reportId}` is **strictly append-only**: updates and deletes are denied (`allow update, delete: if false;`) so anonymous visitors cannot modify or erase submitted records.

## Data Invariants
1. All `create` payloads on `/reports/{reportId}` must contain the exact 8 allowed fields (`customer`, `account`, `accountHash`, `date`, `agent`, `note`, `issueType`, `createdAt`).
2. `account` must strictly match `^[0-9]{1,6}$`, `accountHash` must match `^[a-f0-9]{64}$`, `date` must match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`, and `issueType` must equal `'travede_double_charge'`.
3. String lengths are capped (`customer`: 1–120, `agent`: 1–120, `note`: 0–2000).
4. `createdAt` must equal server `request.time`.
5. Document IDs must match `^[a-zA-Z0-9_-]{1,128}$`.
6. Updates and deletes are unconditionally rejected; all other collections fall through to default-deny.
