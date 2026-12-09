'use client'
import { useEffect, useMemo, useRef } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import type { App } from '@/lib/data'
import { useCompareBasket } from '@/components/CompareBasketProvider'
import { sharedConditionTags } from '@/lib/compareConditions'
import { COMPARE_NAV_ITEMS, resolveCompareSection } from '@/lib/compareNarrativeContent'
import { PageBreadcrumb } from '@/components/PageBreadcrumb'
import CompareNarrativeTables, { COMPARE_SECTION_HEADING_ID } from '@/components/compare/CompareNarrativeTables'
import CompareContentsList from '@/components/compare/CompareContentsList'
import { Pagination } from '@/components/Pagination'

type Props = { allApps: App[] }

/**
 * Comparison tool on the NHS page template: contents list in a one-third
 * column, comparison in two-thirds. One section shows at a time, chosen with
 * ?section= (Back works and links can be shared); Previous/Next step through them.
 * Same frame as the product pages (components/product/PdpFrame.tsx).
 */
export default function CompareClient({ allApps }: Props) {
  const searchParams = useSearchParams()
  const { ids: selectedIds, remove, clear, setFromUrlIds } = useCompareBasket()

  const idsParam = searchParams?.get('ids') ?? ''
  useEffect(() => {
    if (!idsParam) return
    const urlIds = idsParam.split(',').map((s) => s.trim()).filter(Boolean)
    if (urlIds.length > 0) setFromUrlIds(urlIds)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsParam])

  const selected = selectedIds.map((id) => allApps.find((a) => a.id === id)).filter(Boolean) as App[]

  const sharedTags = useMemo(() => sharedConditionTags(selected), [selected])

  const active = resolveCompareSection(searchParams?.get('section'))
  const activeIndex = COMPARE_NAV_ITEMS.findIndex((item) => item.id === active.id)
  const prevItem = activeIndex > 0 ? COMPARE_NAV_ITEMS[activeIndex - 1] : undefined
  const nextItem = COMPARE_NAV_ITEMS[activeIndex + 1]

  /** Section link — keeps ?ids= so a shared comparison stays shareable. */
  const sectionHref = (id: string) => {
    const ids = idsParam
      .split(',')
      .map((s) => encodeURIComponent(s.trim()))
      .filter(Boolean)
      .join(',')
    return `/compare?${ids ? `ids=${ids}&` : ''}section=${encodeURIComponent(id)}`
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

  return (
    <div className="nhsuk-width-container">
      <PageBreadcrumb items={[{ label: 'Comparison tool' }]} />

      <div className="nhsuk-main-wrapper nhsuk-main-wrapper--s">
        {selected.length === 0 ? (
          <div className="nhsuk-grid-row">
            <div className="nhsuk-grid-column-two-thirds">
              <h1 className="nhsuk-heading-xl">Comparison tool</h1>
              <p className="nhsuk-body-l">
                Select up to four digital therapeutics from the same condition area in the catalogue, then choose
                ‘add to compare’ to see them side by side.
              </p>
              <p className="nhsuk-body">No products selected for the comparison tool.</p>
              <Link href="/catalogue" className="nhsuk-link nhsuk-link--no-visited-state hs-font-bold">
                Go to product catalogue
              </Link>
            </div>
          </div>
        ) : (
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
                onRemove={remove}
                onClear={clear}
              />
              <div className="hs-compare-pagination">
                <Pagination
                  previous={prevItem ? { href: sectionHref(prevItem.id), label: prevItem.label } : undefined}
                  next={nextItem ? { href: sectionHref(nextItem.id), label: nextItem.label } : undefined}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
