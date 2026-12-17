'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { App } from '@/lib/data'
import { useCompareSelection } from '@/components/CompareSelectionProvider'
import { MIN_COMPARE, sanitizeIdsForCompare, sharedConditionTags } from '@/lib/compareConditions'
import { catalogueConditionHref, comparisonHref } from '@/lib/compareSelection'
import { isVisibleCondition } from '@/lib/visibleConditions'
import { COMPARE_NAV_ITEMS, resolveCompareSection } from '@/lib/compareNarrativeContent'
import { PageBreadcrumb } from '@/components/PageBreadcrumb'
import CompareNarrativeTables, { COMPARE_SECTION_HEADING_ID } from '@/components/compare/CompareNarrativeTables'
import CompareContentsList from '@/components/compare/CompareContentsList'
import { Pagination } from '@/components/Pagination'

type Props = { allApps: App[] }

/**
 * /compare?ids= is the comparison of those products. Products are picked in
 * the catalogue's compare panel, so /compare on its own goes there, to the
 * condition picked from most recently.
 */
export default function CompareClient({ allApps }: Props) {
  const searchParams = useSearchParams()
  const idsParam = searchParams?.get('ids') ?? ''
  return idsParam ? <CompareView allApps={allApps} idsParam={idsParam} /> : <ToCatalogue />
}

function ToCatalogue() {
  const router = useRouter()
  const { hydrated, latestCondition } = useCompareSelection()
  useEffect(() => {
    if (hydrated) router.replace(catalogueConditionHref(latestCondition))
  }, [hydrated, latestCondition, router])
  return null
}

/**
 * Comparison on the NHS page template: contents list in a one-third column,
 * comparison in two-thirds. The products come from ?ids= (2–4 products that
 * share a condition), not the list, so a link can be shared. One section shows
 * at a time, chosen with ?section= (Back works and links can be shared);
 * Previous/Next step through them.
 * Same frame as the product pages (components/product/PdpFrame.tsx).
 */
function CompareView({ allApps, idsParam }: Props & { idsParam: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { replace } = useCompareSelection()

  const urlIds = useMemo(
    () => idsParam.split(',').map((s) => s.trim()).filter(Boolean),
    [idsParam],
  )
  // Only products that share one condition, at most three.
  const compareIds = useMemo(() => sanitizeIdsForCompare(urlIds, allApps), [urlIds, allApps])
  const selected = useMemo(
    () => compareIds.map((id) => allApps.find((a) => a.id === id)).filter(Boolean) as App[],
    [compareIds, allApps],
  )
  const sharedTags = useMemo(() => sharedConditionTags(selected), [selected])
  const tooFew = selected.length < MIN_COMPARE
  // The catalogue condition these products are compared under.
  const condition = sharedTags.find(isVisibleCondition) ?? null
  const changeHref = catalogueConditionHref(condition)

  // The products on view become that condition's selection, so Change
  // products (and a shared link) opens the catalogue with them ticked.
  // Fewer than two comparable products is not a comparison: go to the catalogue.
  useEffect(() => {
    if (tooFew) {
      router.replace(changeHref)
      return
    }
    if (condition) replace(condition, compareIds)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareIds.join(','), tooFew, condition])

  const active = resolveCompareSection(searchParams?.get('section'))
  const activeIndex = COMPARE_NAV_ITEMS.findIndex((item) => item.id === active.id)
  const prevItem = activeIndex > 0 ? COMPARE_NAV_ITEMS[activeIndex - 1] : undefined
  const nextItem = COMPARE_NAV_ITEMS[activeIndex + 1]

  /** Section link — keeps ?ids= so a shared comparison stays shareable. */
  const sectionHref = (id: string) => comparisonHref(compareIds, id)

  /** Take a product out of this comparison (and so out of the selection). */
  const removeFromComparison = (id: string) => {
    const next = compareIds.filter((x) => x !== id)
    if (condition) replace(condition, next)
    if (next.length < MIN_COMPARE) router.push(changeHref)
    else router.push(comparisonHref(next, active.id))
  }

  // Switching section keeps the same route, so Next won't reset the scroll.
  // Start the new section at the top and move focus to its H1 so screen
  // readers announce it — as a full page load would. Skipped on first render.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shownSection = useRef(active.id)
  useEffect(() => {
    if (shownSection.current === active.id) return
    shownSection.current = active.id
    window.scrollTo({ top: 0, behavior: 'instant' })
    headingRef.current?.focus({ preventScroll: true })
  }, [active.id])

  if (tooFew) return null

  return (
    <div className="nhsuk-width-container">
      <PageBreadcrumb items={[{ label: 'Comparison tool', href: changeHref }, { label: 'Comparing your products' }]} />

      <div className="nhsuk-main-wrapper nhsuk-main-wrapper--s">
        <div className="nhsuk-grid-row">
          <aside className="nhsuk-grid-column-one-third hs-compare-aside">
            <CompareContentsList items={COMPARE_NAV_ITEMS} activeId={active.id} hrefFor={sectionHref} />
          </aside>

          <div className="nhsuk-grid-column-two-thirds hs-pdp-main">
            <h1 className="nhsuk-heading-xl hs-compare-heading" id={COMPARE_SECTION_HEADING_ID} ref={headingRef} tabIndex={-1}>
              <span className="nhsuk-caption-xl">Comparing your products</span>
              {active.label}
            </h1>
            {active.id === 'product-summary' ? (
              <p className="nhsuk-body-l">
                What each product is, the evidence behind it, assurance, what it takes to work locally, NHS
                experience, and cost. Use the sections to move through the comparison.
              </p>
            ) : null}
            <CompareNarrativeTables
              activeId={active.id}
              selected={selected}
              sharedTags={sharedTags}
              onRemove={removeFromComparison}
              changeHref={changeHref}
            />
            <div className="hs-compare-pagination">
              <Pagination
                previous={prevItem ? { href: sectionHref(prevItem.id), label: prevItem.label } : undefined}
                next={nextItem ? { href: sectionHref(nextItem.id), label: nextItem.label } : undefined}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
