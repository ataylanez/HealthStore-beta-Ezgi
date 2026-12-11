# Compare page — acceptance criteria & dev handoff

## Overview

`/compare` has two views:

- **Comparison list** (no `?ids=`): the header "Comparison tool" link opens it. Products saved with "Add to comparison list" are grouped by condition, after GOV.UK "My schools list".
  - The list takes products from **any condition** and has **no limit**.
  - A product tagged with several conditions shows under each one.
  - Each condition is its own page (`/compare?condition=copd`). The left contents list switches between them; an unknown or emptied condition shows the first one.
  - Each page has checkboxes and **Compare selected products**. **Remove selected products** (Undo toast) appears only once a product is ticked.
  - Compare needs 2–4 ticked products from that one condition, so products from different conditions can never be compared.
- **Comparison** (`?ids=a,b&section=…`): the products come from the URL, not the list. The ids are cleaned with `sanitizeIdsForCompare` (one shared condition, at most 4).
  - Fewer than 2 valid ids returns to the list.
  - A shared link adds its products to the list without replacing it.

The comparison view uses the GOV.UK "Find and compare schools" frame. One section shows at a time, chosen from the contents list with `?section=` (Back works; `?ids=` is kept):

1. **Contents list** (one-third column) — the current section is plain bold text; the others are links.
2. **Product summary** (default) — a boxed card (same style as Next steps) with the compared condition, a **Change products** link back to that condition in the list, a Product | Supplier table with Remove per row (removes from this comparison only), then the "what it is" question tables.
3. **Narrative sections** — one per entry in `COMPARE_TABLE_SECTIONS` (`lib/compareNarrativeContent.ts`); the section name is the page H1. Each comparison question is its own two-column table with **products as rows** (Product | Answer).
4. **Next steps** — boxed "Further information" card with product page and supplier per product.
5. **Previous / Next** pagination under every section.

Comparison constraints: **2–4 products**, **same condition area** only (`lib/compareConditions.ts`: `sanitizeIdsForCompare`, `groupByCondition`, `MIN_COMPARE`/`MAX_COMPARE`).

> The row catalogue below predates the narrative content model and is kept for reference; the live rows are defined in `COMPARE_TABLE_SECTIONS`.

---

## Row catalogue → data mapping

| Row label | Primary source | Fallback |
|-----------|----------------|----------|
| Conditions | `condition_tags` via `formatConditionLabels()` | `Not stated` |
| Therapeutic purpose | `context_of_use.therapeutic_purpose` | `one_line_value_proposition` |
| Clinical pathways | `context_of_use.pathways` (joined) | `pathway_tags` (joined, hyphen→space) |
| Care settings | `context_of_use.care_settings` (joined) | `Not stated` |
| Clinical evidence (summary) | First block of `evidence_summary` (split on blank lines), max ~320 chars | `Not stated` |
| Expected benefit | `expected_benefit_note` (truncated) | `Not stated` |
| Deployment maturity | `maturity_level` → `MaturityBadge` | Badge raw key |
| NICE guidance status | `nice_guidance_refs` (+ dates); append `context_of_use.nice_scope` | `Not stated` |
| DTAC status | `dtac_status` → `DtacBadge` | — |
| Onboarding model | `onboarding_model` (title case) + truncated `onboarding_detail` | `Not stated` |
| Live ICB sites | `live_icbs` + abbreviated `live_sites` | Partial if only one present |
| Service wrap | `service_wrap_included` | Yes / No / amber `Not stated` |
| Integrations | `technical_integrations` summary (FHIR, EMIS, devices, dashboard, NHS App, hosting) max ~200 chars | `Not stated` |
| Pricing model | `pricing_model` | `Not stated` |
| Indicative price | First sentence of `indicative_price_text` max ~120 chars | `Not stated` |

Helpers live in [`lib/compareFieldFormat.ts`](../lib/compareFieldFormat.ts). Empty prose uses the shared token **`Not stated`**.

---

## Functional acceptance criteria

- [ ] An empty list shows the empty state with a link to `/catalogue` and no contents list.
- [ ] "Add to comparison list" is never blocked, whatever the condition or the number of products already in the list.
- [ ] The list groups products by condition in `conditions.json` order. The contents list shows "{Condition} ({n})"; the current condition is bold text and the others link to their own page. Only one condition shows at a time.
- [ ] Remove selected products shows only while at least one product is ticked.
- [ ] Ticking fewer than 2 or more than 4 products and choosing Compare shows an inline error.
- [ ] Remove selected products removes them from the list, and the toast's Undo restores them.
- [ ] Ticks are cleared when moving to another condition page.
- [ ] `/compare?ids=` with products from different conditions keeps only those that share the first product's condition. If fewer than 2 remain, it shows the list.
- [ ] With 2–4 products in a comparison, the contents list shows Product summary, every narrative section and Next steps; each link shows only that section, with its name as the H1.
- [ ] `/compare` with no or an unknown `section` shows Product summary.
- [ ] Previous / Next name the neighbouring sections; Product summary has no Previous and Next steps has no Next.
- [ ] Back returns to the previous section.
- [ ] Every comparison table is two columns (Product | Answer) with one row per selected product; no table scrolls horizontally at 375px.
- [ ] Remove takes a product out of every table and leaves the list unchanged. Removing down to 1 product returns to the list. Change products links to that condition's page in the list.
- [ ] Market-preview products show "Not held on the HealthStore" for commercial rows.

---

## Accessibility & content

- [ ] `<caption>` describes the table purpose (screen readers).
- [ ] Every section is a `<section>` with `aria-labelledby` pointing at its H2; product names are `th scope="row"`.
- [ ] Remove buttons retain `aria-label` including app name.

---

## QA smoke matrix

Test with at least:

- **Two COPD apps** (e.g. myCOPD + Luscii) — pathways, integrations, live ICB fields populate.
- **One app** — single column layout; summary grid still readable.
- **Max four apps** — horizontal scroll; sticky column remains usable.

---

## Content backlog (catalogue)

Apps without `context_of_use`, `technical_integrations`, or `evidence_summary` will show **`Not stated`** or shorter excerpts until editors fill JSON fields.


| File | Role |
|------|------|
| [`app/compare/CompareClient.tsx`](../app/compare/CompareClient.tsx) | Page frame: contents list + two-thirds column |
| [`components/compare/CompareNarrativeTables.tsx`](../components/compare/CompareNarrativeTables.tsx) | Your products, per-question tables, Next steps |
| [`components/compare/CompareContentsList.tsx`](../components/compare/CompareContentsList.tsx) | In-page contents list with current-section highlight |
| [`lib/compareNarrativeContent.ts`](../lib/compareNarrativeContent.ts) | Sections, rows and nav items |
| [`lib/compareFieldFormat.ts`](../lib/compareFieldFormat.ts) | Formatting, truncation, fallbacks |
