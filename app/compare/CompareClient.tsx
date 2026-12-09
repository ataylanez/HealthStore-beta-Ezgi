'use client'
import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import type { App } from '@/lib/data'
import { useCompareBasket } from '@/components/CompareBasketProvider'
import { sharedConditionTags } from '@/lib/compareConditions'
import { COMPARE_NAV_ITEMS } from '@/lib/compareNarrativeContent'
import { PageBreadcrumb } from '@/components/PageBreadcrumb'
import CompareNarrativeTables from '@/components/compare/CompareNarrativeTables'
import CompareContentsList from '@/components/compare/CompareContentsList'

type Props = { allApps: App[] }

/**
 * Comparison tool on the NHS page template: contents list in a one-third
 * column (jump links to sections on this page), comparison in two-thirds.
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
              <CompareContentsList items={COMPARE_NAV_ITEMS} />
            </aside>

            <div className="nhsuk-grid-column-two-thirds hs-pdp-main">
              <h1 className="nhsuk-heading-xl">
                <span className="nhsuk-caption-xl">Comparing your products</span>
                Comparison tool
              </h1>
              <p className="nhsuk-body-l">
                What each product is, the evidence behind it, assurance, what it takes to work locally, NHS
                experience, and cost.
              </p>
              <CompareNarrativeTables selected={selected} sharedTags={sharedTags} onRemove={remove} onClear={clear} />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
