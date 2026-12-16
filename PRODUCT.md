# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Frontend (Phase 1, this build): Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Recharts. Client-side CSV/XLSX parsing via PapaParse/SheetJS; state held in memory/localStorage (no backend yet).

Backend (explicitly planned, later phase, not built now): Python, FastAPI, PostgreSQL, SQLAlchemy/Alembic, Gmail API + OAuth 2.0, Celery + Redis for scheduling. Frontend data shapes should stay clean enough to wire to this later without a rework.

No auth in Phase 1 (confirmed): no login screen, lands directly on Overview. Real authentication/roles arrive with the backend phase.

## Users

Primary user: a single internal Financial Accounting Department (one organization, not multi-tenant — confirmed). They currently track receivables and send payment reminders manually from a Streamline CRM export processed through a Google Sheet + Apps Script tool (PayFollowUp, the predecessor to this product). The team includes staff who process the data/send reminders and at least one escalation recipient (referred to as "Priyanka Ma'am" in the predecessor project) who gets notified for Stage 3 / high-value cases.

## Product Purpose

PAYFLOW replaces that manual Google Sheets workflow with a dedicated web application. It takes a Streamline CRM "On Account Receivables Detailed with Ageing" export (CSV/XLSX), identifies companies and their outstanding vouchers, calculates ageing/overdue status, and generates reusable-template-based reminder emails that a human reviews and approves before anything sends. Success = the team never manually recalculates ageing or drafts reminder emails by hand again, while keeping a full human approval gate and complete communication history.

## Positioning

Unlike a generic workflow-automation tool (n8n/Zapier/Make) or a spreadsheet macro, PAYFLOW is a purpose-built, owned application: intelligent column-mapping against the specific Streamline export shape (so "Debit" vs "AgeAmount" vs "Overdue" are never silently conflated), one-consolidated-email-per-company across multiple vouchers, and a mandatory draft → review → approve → send flow before any customer-facing email goes out. It is intentionally narrow to this real receivables-collection workflow rather than a general CRM or mass-mailer.

## Operating Context

- Source data: Streamline CRM's "On Account Receivables Detailed with Ageing" report, exported as CSV or Excel, with exact columns like `S No`, `Vno`, `Date`, `Age`, `Account`, `Debit`, `AgeAmount`, `<30`, `><45`, `><90`, `><360`, `>360`, `DueDays`, `CreditPeriod`, `DueDate`, `OverDueDays`, `OverDueAmt`, `LedgerBalance`, `Executive`, `Unit`. The export does not carry customer email, so company contact emails are managed separately inside the app and must never be guessed/invented.
- Reminder stages are age-based (default thresholds, configurable): Stage 1 (gentle), Stage 2 (follow-up), Stage 3 (final notice, requires manual approval, never auto-sent).
- A voucher stops being reminder-eligible the moment it's marked Paid, Disputed, or On Hold, or is excluded by account/invoice.
- Reporting locale: INR currency, DD-MM-YYYY dates (confirmed, matching the predecessor project and the Streamline export format).
- Predecessor system (`paymentfollowup-` repo, Google Apps Script + Sheets) remains the reference for business rules (stage thresholds, dry-run/test-mode distinction, escalation logic, stop-on-payment behavior) until the new backend reimplements them.

## Capabilities and Constraints

- Phase 1 is frontend-only: file parsing, mapping, ageing calculation, campaign drafting, and email "sending" all run client-side against mock/local state. No real email is ever sent in this phase — any send action must end in a clearly labeled demo/simulated state, never claim real delivery.
- Manual approval is a hard constraint, not a future nice-to-have: the flow is always Upload → Analyze → Generate Draft → Review → Approve → Send, including a final confirmation step showing the exact recipient/subject/body before send.
- Column mapping must be confirmed by a human; the app must not assume which column (Debit vs AgeAmount vs OverDueAmt) is the authoritative outstanding-amount field.
- Marking a voucher Paid must stop its future reminders and update dependent stats (company totals, dashboard) without destroying its historical communication log.
- Duplicate-send prevention for a given reminder stage is a product requirement, not just a backend nicety — the frontend's data model needs a notion of "already reminded at stage X" to support it later.
- Multi-tenant/multi-org support, WhatsApp/SMS, and multiple Gmail accounts are explicitly future scope — not designed into Phase 1's UI now.

## Evidence on Hand

- Predecessor project README and Apps Script source (`Blendintern/paymentfollowup-` on GitHub) document the exact Streamline column names, stage thresholds, dry-run/test-mode semantics, and escalation rules — treated as the functional spec for business logic, not as UI evidence.
- A sample Streamline export exists in that repo's `sample-data/streamline_export_sample.csv`.
- No existing visual design system, logo, or brand assets for PAYFLOW — this is a new product name/identity being introduced with this build.

## Product Principles

1. Human approval before any customer-facing email, always — no stage or setting removes the Stage 3 approval gate or the final send-confirmation step.
2. Never fabricate data: no invented customer emails, no claimed-sent emails that weren't actually sent, no silently-assumed column mappings.
3. One clear outstanding-amount source of truth per voucher, confirmed by a human, never guessed by the app.
4. Paid/Disputed/On Hold/Excluded states must be fully respected everywhere (reminders, stats, dashboards) the moment they're set.
5. Build the frontend's data shapes as if the backend already existed — clean typed interfaces now avoid a rework when FastAPI/Postgres/Gmail OAuth land in the next phase.

## Accessibility & Inclusion

No product-specific accessibility requirement established yet beyond standard web accessibility practice (keyboard navigation, color contrast, screen-reader labeling for status badges that currently rely on color like Paid/Overdue/Disputed).
