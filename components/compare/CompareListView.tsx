'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { App } from '@/lib/data'
import { useCompareBasket } from '@/components/CompareBasketProvider'
import { PageBreadcrumb } from '@/components/PageBreadcrumb'
import CompareContentsList from '@/components/compare/CompareContentsList'
import {
  groupByCondition,
  MAX_COMPARE,
  MIN_COMPARE,
  type ConditionGroup,
} from '@/lib/compareConditions'
import { parseBrowseConditionParam } from '@/lib/catalogueSearch'

/** The comparison list page for one condition. */
export const conditionListHref = (conditionId: string) =>
  `/compare?condition=${encodeURIComponent(conditionId)}`

function supplierOf(app: App): string {
  return typeof app.supplier_name === 'string' ? app.supplier_name : ''
}

/**
 * The comparison list (after GOV.UK "Find and compare schools" > My schools
 * list). Saved products are grouped by condition and each condition is its
 * own page (?condition=), chosen from the left contents list. Users tick 2–4
 * products of that condition and compare them, so products from different
 * conditions can never be compared together.
 */
export default function CompareListView({
  allApps,
  conditionParam,
}: {
  allApps: App[]
  conditionParam: string
}) {
  const { ids, hydrated } = useCompareBasket()

  const groups = useMemo(() => {
    const apps = ids.map((id) => allApps.find((a) => a.id === id)).filter(Boolean) as App[]
    return groupByCondition(apps)
  }, [ids, allApps])

  // Unknown or emptied condition: show the first condition in the list.
  const active = groups.find((g) => g.id === conditionParam) ?? groups[0]

  // Switching condition keeps the same route, so start the new page at the top
  // and move focus to its heading, as a full page load would. Skipped on first render.
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shownCondition = useRef(active?.id)
  useEffect(() => {
    if (!active || shownCondition.current === active.id) return
    const first = shownCondition.current === undefined
    shownCondition.current = active.id
    if (first) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    headingRef.current?.focus({ preventScroll: true })
  }, [active])

  return (
    <div className="nhsuk-width-container">
      <PageBreadcrumb items={[{ label: 'Comparison tool' }]} />

      <div className="nhsuk-main-wrapper nhsuk-main-wrapper--s">
        <div className="nhsuk-grid-row">
          <div className="nhsuk-grid-column-full">
            <h1 className="nhsuk-heading-xl">Your comparison list</h1>
          </div>
        </div>

        {!hydrated ? null : !active ? (
          <div className="nhsuk-grid-row">
            <div className="nhsuk-grid-column-two-thirds">
              <p className="nhsuk-body-l">
                Your comparison list is empty. Choose ‘Add to comparison list’ on any product in the catalogue, then
                come back here to compare up to {MAX_COMPARE} products for the same condition.
              </p>
              <Link href="/catalogue" className="nhsuk-link nhsuk-link--no-visited-state hs-font-bold">
                Go to product catalogue
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="nhsuk-grid-row">
              <div className="nhsuk-grid-column-two-thirds">
                <p className="nhsuk-body-l">
                  Choose which products you want to compare. You can compare up to {MAX_COMPARE} products for the
                  same condition.
                </p>
              </div>
            </div>
            <div className="nhsuk-grid-row">
              <aside className="nhsuk-grid-column-one-third hs-compare-aside">
                <CompareContentsList
                  items={groups.map((g) => ({ id: g.id, label: `${g.label} (${g.apps.length})` }))}
                  activeId={active.id}
                  hrefFor={conditionListHref}
                  label="Conditions in your list"
                />
              </aside>

              <div className="nhsuk-grid-column-two-thirds hs-compare-list">
                {/* key: ticks and errors start fresh on each condition page. */}
                <ConditionSection key={active.id} group={active} headingRef={headingRef} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function ConditionSection({
  group,
  headingRef,
}: {
  group: ConditionGroup
  headingRef: React.RefObject<HTMLHeadingElement | null>
}) {
  const router = useRouter()
  const { removeMany } = useCompareBasket()
  const [checked, setChecked] = useState<string[]>([])
  const [error, setError] = useState('')

  const prefix = `condition-${group.id}`
  const headingId = `${prefix}-heading`
  const errorId = `${prefix}-error`
  const hintId = `${prefix}-hint`
  // Keep ticks only for products still in this condition (after a removal).
  const ticked = checked.filter((id) => group.apps.some((a) => a.id === id))
  const tooFewInList = group.apps.length < MIN_COMPARE

  const toggleChecked = (id: string) => {
    setError('')
    setChecked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const onCompare = (e: FormEvent) => {
    e.preventDefault()
    if (ticked.length < MIN_COMPARE) {
      setError(`Select at least ${MIN_COMPARE} ${group.label} products to compare`)
      return
    }
    if (ticked.length > MAX_COMPARE) {
      setError(`Select no more than ${MAX_COMPARE} ${group.label} products to compare`)
      return
    }
    // Keep the list order so the comparison matches what the user sees.
    const ordered = group.apps.map((a) => a.id).filter((id) => ticked.includes(id))
    router.push(`/compare?ids=${ordered.map(encodeURIComponent).join(',')}&section=product-summary`)
  }

  const onRemove = () => {
    setError('')
    removeMany(ticked)
    setChecked([])
  }

  const catalogueCondition = parseBrowseConditionParam(group.id)
  const catalogueHref =
    catalogueCondition === 'all'
      ? '/catalogue/digital-therapeutics'
      : `/catalogue/digital-therapeutics?condition=${encodeURIComponent(catalogueCondition)}`

  return (
    <section aria-labelledby={headingId}>
      <form onSubmit={onCompare} noValidate>
        <div className={`nhsuk-form-group${error ? ' nhsuk-form-group--error' : ''}`}>
          <fieldset
            className="nhsuk-fieldset"
            aria-describedby={[tooFewInList ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined}
          >
            <legend className="nhsuk-fieldset__legend nhsuk-fieldset__legend--l">
              <h2 className="nhsuk-fieldset__heading hs-compare-heading" id={headingId} ref={headingRef} tabIndex={-1}>
                {group.label}
              </h2>
            </legend>
            {tooFewInList ? (
              <div className="nhsuk-hint" id={hintId}>
                Add another {group.label} product to compare.{' '}
                <Link href={catalogueHref} className="nhsuk-link">
                  Find {group.label} products<span className="nhsuk-u-visually-hidden"> in the catalogue</span>
                </Link>
              </div>
            ) : null}
            {error ? (
              <span className="nhsuk-error-message" id={errorId} role="alert">
                <span className="nhsuk-u-visually-hidden">Error:</span> {error}
              </span>
            ) : null}
            <div className="nhsuk-checkboxes">
              {group.apps.map((app) => {
                const inputId = `${prefix}-${app.id}`
                const supplier = supplierOf(app)
                return (
                  // Divider row wraps the NHS checkbox item, so the item keeps its own padding.
                  <div key={app.id} className="hs-compare-list__row">
                    <div className="nhsuk-checkboxes__item">
                      <input
                        className="nhsuk-checkboxes__input"
                        id={inputId}
                        name={`${group.id}-products`}
                        type="checkbox"
                        value={app.id}
                        checked={ticked.includes(app.id)}
                        onChange={() => toggleChecked(app.id)}
                        aria-describedby={supplier ? `${inputId}-hint` : undefined}
                      />
                      <label className="nhsuk-label nhsuk-checkboxes__label hs-font-bold" htmlFor={inputId}>
                        {app.app_name}
                      </label>
                      {supplier ? (
                        <div className="nhsuk-hint nhsuk-checkboxes__hint" id={`${inputId}-hint`}>
                          {supplier}
                        </div>
                      ) : null}
                    </div>
                  </div>
                )
              })}
            </div>
          </fieldset>
        </div>

        <div className="hs-compare-list__actions">
          <button type="submit" className="nhsuk-button">
            Compare selected products
          </button>
          {/* Only offered once something is ticked. */}
          {ticked.length > 0 ? (
            <button type="button" className="nhsuk-button nhsuk-button--secondary" onClick={onRemove}>
              Remove selected products
            </button>
          ) : null}
        </div>
      </form>
    </section>
  )
}
