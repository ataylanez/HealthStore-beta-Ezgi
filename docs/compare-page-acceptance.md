# Compare page — acceptance criteria & dev handoff

## Overview

The `/compare` route uses the GOV.UK "Find and compare schools" frame. One section shows at a time, chosen from the contents list with `?section=` (Back works; `?ids=` is kept):

1. **Contents list** (one-third column) — the current section is plain bold text; the others are links.
2. **Product summary** (default) — a boxed card (same style as Next steps) with the compared condition, Product | Supplier table with Remove per row, Clear all, then the "what it is" question tables.
3. **Narrative sections** — one per entry in `COMPARE_TABLE_SECTIONS` (`lib/compareNarrativeContent.ts`); the section name is the page H1. Each comparison question is its own two-column table with **products as rows** (Product | Answer).
4. **Next steps** — boxed "Further information" card with product page and supplier per product.
5. **Previous / Next** pagination under every section.

Constraints unchanged: **up to four apps**, **same condition area** only (`CompareBasketProvider` + `sanitizeIdsForCompare`).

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

- [ ] Empty basket shows the empty state with a link to `/catalogue` and no contents list.
- [ ] With 1–4 apps selected, the contents list shows Product summary, every narrative section and Next steps; each link shows only that section, with its name as the H1.
- [ ] `/compare` with no or an unknown `section` shows Product summary.
- [ ] Previous / Next name the neighbouring sections; Product summary has no Previous and Next steps has no Next.
- [ ] Back returns to the previous section.
- [ ] Every comparison table is two columns (Product | Answer) with one row per selected product; no table scrolls horizontally at 375px.
- [ ] Remove takes a product out of every table; Clear all shows the empty state.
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
