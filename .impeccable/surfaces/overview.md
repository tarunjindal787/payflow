---
version: 1
slug: "overview"
primary_target: "overview"
related_targets: ["upload","companies","receivables","email-campaigns","email-templates","followup-history","settings"]
---

## Direction contract

THESIS: Every receivable has a status journey, not a static yes/no overdue flag — PAYFLOW refuses the card-grid "equal KPI tiles" dashboard default in favor of a Status Chart mentality (Not Due → Stage 1 → Stage 2 → Stage 3-Pending → Paid) where any company's place in the collection pipeline is legible at a glance, the way a traveler reads a railway reservation chart.

OWN-WORLD: White/light-grey ground, deep navy type, one committed blue accent doing real work (marking "needs attention") rather than decoration — translated from the chart world's confidence, not its literal yellow/black signage. Bold tabular numerals for amounts/days, clear caps-set stage labels. Density: generous enough to scan a status row at a glance (Operate-mode restraint). Signature move: a horizontal Status Chart strip, repeated at every scope (portfolio on Overview, per-company on Companies, per-campaign on Email Campaigns) — segments sized by ₹ amount not just count (raised from the star-atlas challenger's magnitude-as-size discipline), clickable to cross-filter the table beneath instantly, with a visible "stamp" animation the moment a Stage-3 item is approved.

STORY: Staff open PAYFLOW and immediately see the Status Chart summarizing where every company sits in the pipeline; they know who needs action today because pending approvals and newly-overdue entries are highlighted on the chart itself; drilling into a company shows its own mini status chart plus full voucher ledger; nothing ever reads as "sent" unless it was actually confirmed.

FIRST VIEWPORT: Slim collapsible nav rail (standard web nav, not a themed costume). Headline leads with ONE large "Total Outstanding" figure plus the Status Chart strip directly beneath it — raised from the Saville-catalog challenger's restraint discipline, this replaces a wall of six equal KPI cards. A secondary, smaller KPI row (Overdue Amount, Overdue Companies, Pending Approvals, Emails Sent) sits below, restrained. "Upload New Report" and "Review Pending Approvals" are primary buttons beside the headline, not buried in a card. Below: a two-column area — dense, hairline-ruled "Companies Requiring Attention" list (raised from the Japanese-high-density challenger's disciplined grid) and "Recent Activity".

FORM: Assigned build candidate (grounded direction list ordered by resonance: Credit-Rating Gauge, Bank Passbook, Cheque Counterfoil, Courier Tracking, GST Portal, Railway Status Chart ← built, Dot-Matrix MIS). Weighed against six catalog challengers (split-flap concourse: competitive — kept as declined-to-full alternate, offered to user, not chosen; airport wayfinding: competitive; Japanese high-density site: declined, donated dense-grid discipline; 19th-c. lexicon plate page: declined, donated persistent-context-strip idea (used for sticky ageing-bracket headers in long tables); star atlas: declined, donated magnitude-as-size encoding; Saville catalog sleeve: declined, donated negative-space/one-instrument-owns-the-field restraint). User chose this assigned direction directly over the Credit-Rating pick, the Live-Cascade-Board (split-flap) challenger, and the Classic-Clean-SaaS standing exit. seed: b17633d8e919f54b

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

## Scope and mode

Mode: Operate. Scope: project-wide shell + all 8 pages (Overview, Upload Data, Companies, Receivables, Email Campaigns, Email Templates, Follow-up History, Settings) — the Status Chart motif and palette/type/density apply across all of them, not just Overview.

Audience/job: Indian SME Financial Accounting Department staff processing a Streamline CRM ageing export, reviewing/approving reminder emails, tracking follow-up history daily.

Constraints: No gradients, no excessive cards/borders, no clutter (user's explicit brief). Phase 1 is frontend-only — no real email send (ends in "Demo Sent"), no backend. INR currency, DD-MM-YYYY dates. No login/auth screen this phase.

Unresolved decisions: exact Tailwind/shadcn token values, font pairing, chart library theming — resolved during build, recorded in DESIGN.md at finish.
