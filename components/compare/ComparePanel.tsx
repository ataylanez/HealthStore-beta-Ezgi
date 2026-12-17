'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Link from 'next/link'
import type { App } from '@/lib/data'
import { useCompareSelection } from '@/components/CompareSelectionProvider'
import { MAX_COMPARE, MIN_COMPARE } from '@/lib/compareConditions'
import { comparisonHref } from '@/lib/compareSelection'

/**
 * Compare panel — sits under the catalogue filters. Comparing needs a condition
 * filter, so every product in a comparison shares that condition; up to
 * MAX_COMPARE products are picked with the "Compare" checkbox on each card.
 * From tablet it is a box in the left column; on small screens it is a bar
 * fixed to the bottom of the screen (shown once something is picked), as the
 * stacked left column would be out of view.
 */
export default function ComparePanel({
  condition,
  conditionLabel,
  allApps,
}: {
  /** The applied condition filter, or 'all'. */
  condition: string
  conditionLabel: string
  allApps: App[]
}) {
  const { hydrated, selectionFor, remove, clear } = useCompareSelection()
  const id = useId()
  const [barOpen, setBarOpen] = useState(false)

  const ids = condition === 'all' ? [] : selectionFor(condition)
  const picked = ids.map(i => allApps.find(a => a.id === i)).filter(Boolean) as App[]
  const n = picked.length
  const canCompare = n >= MIN_COMPARE
  const count = `${n} of ${MAX_COMPARE}`

  // Announce changes to the count (not on first render or condition change).
  const [announcement, setAnnouncement] = useState('')
  const prev = useRef<{ condition: string; ids: string[] } | null>(null)
  useEffect(() => {
    if (!hydrated) return
    const before = prev.current
    prev.current = { condition, ids }
    if (!before || before.condition !== condition) return
    const added = ids.find(i => !before.ids.includes(i))
    const removed = before.ids.find(i => !ids.includes(i))
    const name = (i: string) => allApps.find(a => a.id === i)?.app_name ?? 'Product'
    if (added) setAnnouncement(`${name(added)} added. ${count} selected for comparison.`)
    else if (removed) setAnnouncement(`${name(removed)} removed. ${count} selected for comparison.`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, condition, ids.join(',')])

  useEffect(() => {
    if (n === 0) setBarOpen(false)
  }, [n])

  const list = () => (
    <ul className="nhsuk-list hs-compare-panel__list">
      {picked.map(app => (
        <li key={app.id} className="hs-compare-panel__item">
          <span className="hs-font-bold">{app.app_name}</span>
          <button
            type="button"
            className="hs-filter-panel__clear"
            onClick={() => remove(condition, app.id)}
          >
            Remove<span className="nhsuk-u-visually-hidden"> {app.app_name} from comparison</span>
          </button>
        </li>
      ))}
    </ul>
  )

  const compareButton = canCompare ? (
    <Link href={comparisonHref(ids)} className="nhsuk-button nhsuk-u-margin-bottom-0 no-underline">
      Compare products
    </Link>
  ) : null

  return (
    <>
      <div aria-live="polite" aria-atomic="true" className="nhsuk-u-visually-hidden">
        {announcement}
      </div>

      {/* Tablet and up: box in the left column, under the filters. */}
      <section className="hs-compare-panel" aria-labelledby={`${id}-heading`}>
        <h2 className="nhsuk-heading-s hs-compare-panel__title" id={`${id}-heading`}>
          {condition === 'all' ? 'Compare products' : `Compare ${conditionLabel} products`}
        </h2>
        <div className="hs-compare-panel__content">
          {condition === 'all' ? (
            <p className="nhsuk-body-s nhsuk-u-margin-bottom-0">
              Choose a condition in the filter to compare up to {MAX_COMPARE} products for the same condition.
            </p>
          ) : !hydrated ? null : (
            <>
              <p className="nhsuk-body-s hs-compare-panel__count">
                <strong>{count}</strong> selected
              </p>
              {n === 0 ? (
                <p className="nhsuk-body-s nhsuk-u-margin-bottom-0">
                  Tick ‘Compare’ on up to {MAX_COMPARE} products to compare them side by side.
                </p>
              ) : (
                <>
                  {list()}
                  {!canCompare ? (
                    <p className="nhsuk-hint nhsuk-body-s">Select at least {MIN_COMPARE} products to compare.</p>
                  ) : null}
                  <div className="hs-filter-panel__actions">
                    {compareButton}
                    <button type="button" className="hs-filter-panel__clear" onClick={() => clear(condition)}>
                      Clear selection
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </section>

      {/* Small screens: bar fixed to the bottom once something is picked. */}
      {hydrated && condition !== 'all' && n > 0 ? (
        <section className="hs-compare-bar" aria-label={`Compare ${conditionLabel} products`}>
          {barOpen ? (
            <div className="hs-compare-bar__panel" id={`${id}-bar-panel`}>
              {list()}
              <button type="button" className="hs-filter-panel__clear" onClick={() => clear(condition)}>
                Clear selection
              </button>
            </div>
          ) : null}
          <div className="hs-compare-bar__row">
            <button
              type="button"
              className="hs-compare-bar__toggle"
              aria-expanded={barOpen}
              aria-controls={`${id}-bar-panel`}
              onClick={() => setBarOpen(o => !o)}
            >
              Compare <strong>{count}</strong>
              <span className="nhsuk-u-visually-hidden"> selected, {barOpen ? 'hide' : 'show'} products</span>
            </button>
            {compareButton ?? (
              <span className="nhsuk-body-s nhsuk-u-margin-bottom-0">Select at least {MIN_COMPARE}</span>
            )}
          </div>
        </section>
      ) : null}
    </>
  )
}
