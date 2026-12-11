'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { App } from '@/lib/data'
import { useCompareBasket } from '@/components/CompareBasketProvider'
import { MIN_COMPARE, sanitizeIdsForCompare, sharedConditionTags } from '@/lib/compareConditions'
import { COMPARE_NAV_ITEMS, resolveCompareSection } from '@/lib/compareNarrativeContent'
import { PageBreadcrumb } from '@/components/PageBreadcrumb'
import CompareNarrativeTables, { COMPARE_SECTION_HEADING_ID } from '@/components/compare/CompareNarrativeTables'
import CompareContentsList from '@/components/compare/CompareContentsList'
import { Pagination } from '@/components/Pagination'
import CompareListView, { conditionListHref } from '@/components/compare/CompareListView'

type Props = { allApps: App[] }

/**
 * /compare — without ?ids= it is the comparison list, one condition per page
 * (?condition=); with ?ids= it is the comparison of those products.
 */
export default function CompareClient({ allApps }: Props) {
  const searchParams = useSearchParams()
  const idsParam = searchParams?.get('ids') ?? ''
  return idsParam ? (
    <CompareView allApps={allApps} idsParam={idsParam} />
  ) : (
    <CompareListView allApps={allApps} conditionParam={searchParams?.get('condition') ?? ''} />
  )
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
  const { add } = useCompareBasket()

  const urlIds = useMemo(
    () => idsParam.split(',').map((s) => s.trim()).filter(Boolean),
    [idsParam],
  )
  // Only products that share one condition, at most four.
  const compareIds = useMemo(() => sanitizeIdsForCompare(urlIds, allApps), [urlIds, allApps])
  const selected = useMemo(
    () => compareIds.map((id) => allApps.find((a) => a.id === id)).filter(Boolean) as App[],
    [compareIds, allApps],
  )
  const sharedTags = useMemo(() => sharedConditionTags(selected), [selected])
  const tooFew = selected.length < MIN_COMPARE

  // A shared link adds its products to the list, without replacing it.
  // Fewer than two comparable products is not a comparison: go to the list.
  useEffect(() => {
    if (compareIds.length > 0) add(compareIds)
    if (tooFew) router.replace('/compare')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compareIds.join(','), tooFew])

  const active = resolveCompareSection(searchParams?.get('section'))
  const activeIndex = COMPARE_NAV_ITEMS.findIndex((item) => item.id === active.id)
  const prevItem = activeIndex > 0 ? COMPARE_NAV_ITEMS[activeIndex - 1] : undefined
  const nextItem = COMPARE_NAV_ITEMS[activeIndex + 1]

  /** Section link — keeps ?ids= so a shared comparison stays shareable. */
  const hrefFor = (ids: string[], section: string) =>
    `/compare?ids=${ids.map(encodeURIComponent).join(',')}&section=${encodeURIComponent(section)}`
  const sectionHref = (id: string) => hrefFor(compareIds, id)

  /** Take a product out of this comparison only; it stays in the list. */
  const removeFromComparison = (id: string) => {
    const next = compareIds.filter((x) => x !== id)
    if (next.length < MIN_COMPARE) router.push(changeHref)
    else router.push(hrefFor(next, active.id))
  }
  const changeHref = sharedTags[0] ? conditionListHref(sharedTags[0]) : '/compare'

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
