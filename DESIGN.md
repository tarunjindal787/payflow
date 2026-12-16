---
name: PAYFLOW
description: Payment follow-up manager for a receivables collections team — status-chart-first, restrained fintech palette.
colors:
  deep-navy-ink: "oklch(0.24 0.045 258)"
  collection-blue: "oklch(0.52 0.16 258)"
  settlement-green: "oklch(0.6 0.135 152)"
  attention-amber: "oklch(0.72 0.14 65)"
  overdue-red: "oklch(0.58 0.19 25)"
  stage-one-blue: "oklch(0.56 0.14 240)"
  paper-white: "oklch(0.995 0.002 255)"
  cool-mist: "oklch(0.967 0.005 258)"
  hairline-grey: "oklch(0.92 0.008 258)"
  muted-ink: "oklch(0.48 0.03 258)"
  sidebar-midnight: "oklch(0.18 0.035 262)"
typography:
  display:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.02em"
  title:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "IBM Plex Sans, Inter, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.3
  tabular:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
rounded:
  sm: "0.375rem"
  md: "0.5rem"
  lg: "0.625rem"
  xl: "0.875rem"
  full: "9999px"
spacing:
  xs: "0.375rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.collection-blue}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.deep-navy-ink}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  status-badge-overdue:
    backgroundColor: "{colors.overdue-red}"
    textColor: "{colors.overdue-red}"
    rounded: "{rounded.full}"
    padding: "0.125rem 0.5rem"
  status-badge-success:
    backgroundColor: "{colors.settlement-green}"
    textColor: "{colors.settlement-green}"
    rounded: "{rounded.full}"
    padding: "0.125rem 0.5rem"
---

# Design System: PAYFLOW

## Overview

**Creative North Star: "The Status Chart"**

PAYFLOW treats every receivable as a journey, not a static overdue flag — modeled on the Indian railway reservation chart, where a traveler reads their status (Waiting → RAC → Confirmed) at a glance from a ranked, color-coded chart. PAYFLOW's equivalent is the **Status Chart**: a horizontal, amount-weighted strip of segments (Not Due → Stage 1 → Stage 2 → Stage 3-Pending → Paid) that repeats at every scope — portfolio-wide on Overview, per-company on the Companies drill-down, per-campaign on Email Campaigns — so the mental model of "where is this in its collection journey" stays constant across the whole product.

This is an Operate-mode financial tool for a small internal accounting team, not a marketing surface: the world supplies type, palette, density and one signature move (the Status Chart), and nothing else — navigation, controls and data tables stay standard web components a user already knows how to operate. The palette is a restrained, committed single-hue strategy: white/near-white ground, deep navy ink for text, one collection-blue accent doing real work (marking "this needs attention"), with status color doing the rest (green = settled, amber = pending escalation, red = overdue/critical). A near-black navy sidebar anchors the shell without competing with the data.

Key Characteristics:
- One large hero figure (Total Outstanding) leads every scope, never a wall of equal KPI cards
- The Status Chart is the signature move — amount-weighted segments, clickable to cross-filter, never a progress-bar cliché
- Dense, hairline-ruled tables for scanning many rows at a glance (Operate-mode restraint, not decoration)
- Sequential, single-hue chart ramps (never a rainbow) for ageing severity and ranked magnitude

## Colors

A restrained palette: a white/near-white ground carries almost everything, with one committed blue accent and four reserved status colors doing the only real color work on the page.

### Primary
- **Collection Blue** (`oklch(0.52 0.16 258)`): the one accent color. Primary buttons, active nav indicator, links, Stage 1 status, chart bars ranking plain magnitude (e.g. Top Companies). Used sparingly — it marks "act here," never decoration.

### Neutral
- **Deep Navy Ink** (`oklch(0.24 0.045 258)`): all body text and headings. Never pure black — the same blue hue as the accent, desaturated and darkened, so text and accent read as one family.
- **Paper White** (`oklch(0.995 0.002 255)`): page background.
- **Cool Mist** (`oklch(0.967 0.005 258)`): muted surface backgrounds (secondary buttons, input fills, hover states).
- **Hairline Grey** (`oklch(0.92 0.008 258)`): borders, dividers, table rules — always a hairline, never a heavier rule.
- **Muted Ink** (`oklch(0.48 0.03 258)`): secondary/caption text, axis labels, table sub-text.
- **Sidebar Midnight** (`oklch(0.18 0.035 262)`): the one dark surface in the system — the navigation rail only. Nothing else in the product uses a dark ground.

### Status (reserved — never reused for plain categorical data)
- **Settlement Green** (`oklch(0.6 0.135 152)`): Paid / settled / sent-successfully states only.
- **Attention Amber** (`oklch(0.72 0.14 65)`): Stage 2 (follow-up) and "pending" states.
- **Overdue Red** (`oklch(0.58 0.19 25)`): Stage 3 (final notice), overdue amounts, critical ageing. Also the single-hue sequential ramp base for the Ageing Distribution chart (lighter → darker red encodes rising severity).
- **Stage One Blue** (`oklch(0.56 0.14 240)`): a distinct, cooler blue from the primary accent, reserved for Stage 1 (gentle reminder) so it never gets confused with the primary action color at a glance.

### Named Rules
**The One Accent Rule.** Collection Blue is the only non-status color permitted to carry visual weight (filled buttons, active states, primary chart bars). Everything else is ink, paper, or a reserved status color — never a second decorative accent.

## Typography

**Body/UI Font:** IBM Plex Sans (with Inter, system-ui fallback)
**Tabular Font:** IBM Plex Mono — reserved for columns of numbers that must align vertically (table amounts, axis ticks), never for prose or as a "technical" costume.

**Character:** A workhorse grotesk chosen over the training-data-default Inter/Geist pairing for a small, deliberate point of character befitting a financial product, without sacrificing the legibility an Operate-mode dashboard demands.

### Hierarchy
- **Display** (600, 2.75rem, tight leading, -0.02em tracking): the single hero figure per scope — Total Outstanding on Overview, a company's total on its drill-down. Proportional figures, not tabular (reserve tabular-nums for columns).
- **Title** (600, 1.25rem): page titles, dialog titles.
- **Body** (400, 0.875rem): table cells, form labels, paragraph copy.
- **Label** (500, 0.75rem): captions, stat-tile labels, muted secondary text.

### Named Rules
**The Tabular-in-Columns Rule.** `font-variant-numeric: tabular-nums` (the `.tabular` utility class) is applied only to numbers inside table columns and chart axis ticks, where vertical alignment matters — never to a standalone hero or stat-tile figure, which keeps its font's natural proportional spacing.

## Layout

A standard two-pane app shell: a collapsible navigation rail (240px expanded / 64px collapsed on desktop, an off-canvas Sheet drawer below the `lg` breakpoint) plus a scrollable content column with a sticky top bar (search, notifications, date, profile). Content padding is `px-6 py-6` on mobile, stepping up to `px-8 py-7` at `lg`. Page content uses CSS Grid/Flexbox with `flex-wrap` on every header action row so button groups reflow rather than overflow on narrow viewports. Dense tables (Companies, Receivables, Campaigns, History) scroll horizontally inside their own `overflow-x-auto` container rather than squeezing the whole page.

## Elevation & Depth

Flat by default. Cards carry a hairline border (`oklch(0.92 0.008 258)`) and a very soft ambient shadow only on overlays (dialogs, dropdowns, the command palette) — never a structural shadow on resting content. Depth is communicated through tonal layering (paper white → cool mist → card white) rather than drop shadows.

## Shapes

Gently rounded throughout: `0.5rem`–`0.625rem` radius on cards, inputs and buttons; full pill radius on status badges and the Status Chart's rounded bar ends. No sharp corners, no neobrutalist hard-offset shadows — this is a precise, calm Operate surface, not an expressive one.

## Components

### Buttons
- **Shape:** `rounded-md` (0.5rem)
- **Primary:** Collection Blue fill, white text — the one filled-button color in the system.
- **Outline/Ghost:** transparent background, navy-ink text, hairline border on outline variant only.

### Status Badges
- **Style:** full-pill radius, 15%-opacity tint of the status color as background, full-strength status color as text — never a solid status-color fill with white text (reserved for the Status Chart's bar segments only, to keep badges visually lighter than the signature chart).

### The Status Chart (signature component)
- A horizontal multi-segment bar, each segment's width proportional to ₹ amount (never raw count), each segment colored by its reserved status color (grey = Not Due, Stage 1 blue, Attention Amber, Overdue Red for Stage 3, Settlement Green for Paid).
- A legend row beneath repeats each segment as a colored dot + label + amount, clickable to cross-filter the table below it.
- A pending Stage-3 segment carries an animated pulse dot and "● PENDING" text — the only animated/pulsing element in the system, reserved for this one state so it stays meaningful.

### Cards / Containers
- **Corner Style:** 0.625rem radius
- **Background:** card white on paper-white page background
- **Border:** hairline grey, 1px
- **Internal Padding:** 1.5rem (`lg` spacing token)

### Tables
- Hairline row dividers, no zebra striping, no vertical column borders. Status columns always render through the shared badge components, never ad hoc colored text.

### Navigation
- Sidebar: Sidebar Midnight background, white/near-white text at 70% opacity for inactive items, full opacity + a 2px Collection-Blue left indicator bar for the active item. Mobile: identical nav content inside a left-anchored Sheet drawer, triggered by a hamburger icon in the top bar below the `lg` breakpoint.

## Do's and Don'ts

### Do:
- **Do** size every Status Chart segment by ₹ amount, never by count alone.
- **Do** reserve Overdue Red, Attention Amber and Settlement Green exclusively for their named states — never repurpose them as decorative or categorical colors elsewhere.
- **Do** lead every scope (portfolio, company, campaign) with one hero figure before any secondary stat row.
- **Do** wrap header action-button rows in `flex-wrap` so they reflow on narrow viewports instead of clipping.

### Don't:
- **Don't** add a second accent color alongside Collection Blue — every other color on the page is ink, paper, or a reserved status color.
- **Don't** render six equal-sized KPI cards as the page's primary structure; the hero figure + Status Chart is the lead, secondary stats stay a restrained inline row.
- **Don't** animate chart bars on mount in a way that leaves them in an indeterminate state when captured or interacted with mid-animation — data-dense Operate charts render their final state immediately (`isAnimationActive={false}`).
- **Don't** let a hidden numeric chart axis "nice-round" its domain without checking the rendered proportions — verify a chart's longest bar actually reads as the largest value before shipping it.
