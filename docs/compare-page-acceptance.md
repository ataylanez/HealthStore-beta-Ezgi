# Compare page — acceptance criteria & dev handoff

## Overview

Products are picked for comparison in the **compare panel** on the catalogue (`/catalogue/digital-therapeutics`), under the filters. `/compare?ids=…` shows the comparison.

- **Compare panel** (`components/compare/ComparePanel.tsx`, state in `lib/compareSelection.ts`):
  - Comparing needs a **condition filter**. With "All conditions" the cards have no compare control and the panel says to choose a condition.
  - Under a condition, each card has a **Compare** checkbox. Up to **3** products; once 3 are picked the other checkboxes are disabled with the hint "You can compare up to 3 products".
  - Pulmonary rehab counts as COPD, as in the condition filter.
  - The panel lists the picked products (Remove each), **Compare products** once 2 or more are picked, and **Clear selection** (Undo toast).
  - The selection is kept **per condition** in localStorage: changing the filter and coming back keeps the picks.
  - Below the NHS grid breakpoint the panel becomes a **bar fixed to the bottom** of the screen once a product is picked ("Compare n of 3" + Compare products); the toggle shows the picked products.
- **Product page**: "Compare with other {Condition} products" picks the product for its first condition and opens the catalogue filtered to it.
- **`/compare` without `?ids=`** redirects to the catalogue, filtered to the condition picked from most recently. The nav "Comparison tool" count is that condition's selection.
- **Comparison** (`?ids=a,b&section=…`): the ids are cleaned with `sanitizeIdsForCompare` (one shared condition, at most 3). They become that condition's selection, so a shared link and **Change products** open the catalogue with them ticked.
  - Fewer than 2 valid ids returns to the catalogue.

The comparison view uses the GOV.UK "Find and compare schools" frame. One section shows at a time, chosen from the contents list with `?section=` (Back works; `?ids=` is kept):

1. **Contents list** (one-third column) — the current section is plain bold text; the others are links.
2. **Product summary** (default) — a boxed card (same style as Next steps) with the compared condition, a **Change products** link back to the catalogue filtered to that condition, a Product | Supplier table with Remove per row (also removes it from the selection), then the "what it is" question tables.
3. **Narrative sections** — one per entry in `COMPARE_TABLE_SECTIONS` (`lib/compareNarrativeContent.ts`); the section name is the page H1. Each comparison question is its own two-column table with **products as rows** (Product | Answer).
4. **Next steps** — boxed "Further information" card with product page and supplier per product.
5. **Previous / Next** pagination under every section.

Comparison constraints: **2–3 products**, **same condition area** only (`lib/compareConditions.ts`: `sanitizeIdsForCompare`, `MIN_COMPARE`/`MAX_COMPARE`).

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

- [ ] With "All conditions" applied, cards have no Compare checkbox and the panel asks for a condition.
- [ ] Under a condition, ticking Compare adds the product to the panel; a 4th checkbox is disabled with its hint.
- [ ] Compare products shows only with 2 or 3 picked; otherwise the panel says to select at least 2.
- [ ] Clear selection empties that condition only; the toast's Undo restores it.
- [ ] Switching condition shows that condition's own selection; switching back keeps the earlier picks.
- [ ] At 375px the bottom bar appears after the first pick and the last card is not hidden behind it.
- [ ] `/compare?ids=` with products from different conditions keeps only those that share the first product's condition, at most 3. If fewer than 2 remain, it goes to the catalogue.
- [ ] `/compare` with no ids goes to the catalogue filtered to the latest condition picked from.
- [ ] With 2–3 products in a comparison, the contents list shows Product summary, every narrative section and Next steps; each link shows only that section, with its name as the H1.
- [ ] `/compare` with no or an unknown `section` shows Product summary.
- [ ] Previous / Next name the neighbouring sections; Product summary has no Previous and Next steps has no Next.
- [ ] Back returns to the previous section.
- [ ] Every comparison table is two columns (Product | Answer) with one row per selected product; no table scrolls horizontally at 375px.
- [ ] Remove takes a product out of every table and out of the selection. Removing down to 1 product returns to the catalogue. Change products opens the catalogue filtered to that condition with the products ticked.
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
