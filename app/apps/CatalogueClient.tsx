'use client'
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { getConditionAreas, supervisionLabels, type App } from '@/lib/data'
import { MaturityBadge, SupervisionBadge, ConditionTag } from '@/components/Badges'
import ComparePanel from '@/components/compare/ComparePanel'
import { useCompareSelection } from '@/components/CompareSelectionProvider'
import { MAX_COMPARE } from '@/lib/compareConditions'
import { X } from 'lucide-react'
import { parseBrowseConditionParam } from '@/lib/catalogueSearch'
import { PageBreadcrumb } from '@/components/PageBreadcrumb'
import { getProductNarrative } from '@/lib/content/productNarratives'
import { catalogueSummary } from '@/lib/pdpSummary'
import { isMarketPreview } from '@/lib/marketPreview'

const supervisionOptions = Object.entries(supervisionLabels).map(([id, label]) => ({ id, label }))

const conditionAreas = getConditionAreas()
/** Condition sections, in conditions.json order. Pulmonary rehab is folded into COPD. */
const conditionSections = conditionAreas
  .filter(c => c.id !== 'pulmonary_rehab')
  .map(c => ({
    id: c.id,
    label: c.id === 'copd' ? 'COPD and pulmonary rehab' : c.label,
    anchor: `condition-${c.id}`,
  }))

function ProductCard({ app }: { app: App }) {
const conditionOptions = [
  { id: 'all', label: 'All conditions' },
  ...conditionAreas
    .filter(c => c.id !== 'pulmonary_rehab')
    .map(c => ({
      id: c.id,
      label: c.id === 'copd' ? 'COPD and pulmonary rehab' : c.label,
    })),
]
/**
 * "Compare" checkbox on a card — only under a condition filter, so every
 * product picked shares it. Disabled once MAX_COMPARE others are picked.
 */
function CompareCheckbox({ app, condition }: { app: App; condition: string }) {
  const { hydrated, isSelected, isFull, toggle } = useCompareSelection()
  const checked = hydrated && isSelected(condition, app.id)
  const blocked = hydrated && !checked && isFull(condition)
  const inputId = `compare-${app.id}`
  return (
    <div className="nhsuk-checkboxes nhsuk-checkboxes--small hs-card-compare">
      <div className="nhsuk-checkboxes__item">
        <input
          id={inputId}
          className="nhsuk-checkboxes__input"
          type="checkbox"
          checked={checked}
          disabled={blocked}
          onChange={() => toggle(condition, app.id)}
          aria-describedby={blocked ? `${inputId}-hint` : undefined}
        />
        <label className="nhsuk-label nhsuk-checkboxes__label" htmlFor={inputId}>
          Compare<span className="nhsuk-u-visually-hidden"> {app.app_name}</span>
        </label>
        {blocked ? (
          <div className="nhsuk-hint nhsuk-checkboxes__hint" id={`${inputId}-hint`}>
            You can compare up to {MAX_COMPARE} products
          </div>
        ) : null}
      </div>
    </div>
  )
}

function ProductCard({ app, condition }: { app: App; condition: string }) {
  const narrative = getProductNarrative(app.slug)
  const cardDescription = catalogueSummary(app, narrative)
  return (
    <li key={app.id}>
      <article className="nhsuk-card" aria-labelledby={`app-card-${app.id}`}>
        <div className="nhsuk-card__content">
          <div className="flex items-start gap-3">
            {app.logo_path && (
              <Image src={app.logo_path} alt="" width={40} height={40} className="flex-shrink-0" />
            )}
            <div className="min-w-0 flex-1">
              <h3 id={`app-card-${app.id}`} className="nhsuk-card__heading nhsuk-heading-m nhsuk-u-margin-bottom-1">
                <Link className="nhsuk-card__link" href={`/apps/${app.slug}`}>{app.app_name}</Link>
              </h3>
              <p className="nhsuk-body-s" style={{ color: 'var(--text-secondary)' }}>{app.supplier_name}</p>
            </div>
            {app.nhse_125k_eligible && app.slug !== 'clinitouch' && (
              <span className="badge badge-green" style={{ flexShrink: 0 }}>
                ★ NHSE £125k
              </span>
            )}
          </div>

          <p className="nhsuk-card__description nhsuk-body-m" style={{ color: 'var(--text-secondary)' }}>
            {cardDescription}
          </p>

          <div className="flex flex-wrap gap-1 nhsuk-u-margin-bottom-4">
            {app.condition_tags.map((t: string) => (
              <ConditionTag key={t} tag={t} />
            ))}
            <SupervisionBadge model={app.supervision_model} />
            {app.maturity_level ? <MaturityBadge level={app.maturity_level} hideEstablished /> : null}
            {isMarketPreview(app) && (
              <span className="badge badge-grey">Not available to commission</span>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href={`/apps/${app.slug}`}
              className="nhsuk-button nhsuk-u-margin-bottom-0 inline-flex items-center justify-center gap-2 align-top no-underline max-sm:w-full"
            >
              View product details
            </Link>
            {condition !== 'all' ? <CompareCheckbox app={app} condition={condition} /> : null}
          </div>
        </div>
      </article>
    </li>
  )
}

function appMatchesCondition(app: App, conditionId: string): boolean {
  if (conditionId === 'all') return true
  if (conditionId === 'copd') {
    return app.condition_tags.includes('copd') || app.condition_tags.includes('pulmonary_rehab')
  }
  return app.condition_tags.includes(conditionId)
}

/**
 * Nested facet accordion — mirrors GOV.UK `.app-c-filter-section` (details/summary
 * with a chevron that flips when open). Collapsed unless `open` is set.
 */
function FilterSection({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="hs-filter-section group" open={open}>
      <summary className="hs-filter-section__summary">
        <span className="hs-filter-section__heading">{title}</span>
      </summary>
      <div className="hs-filter-section__content">{children}</div>
    </details>
  )
}

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span
      className="pill hs-text-caption"
      style={{
        background: '#E6F0FB',
        color: 'var(--nhs-dark)',
        border: '1px solid var(--nhs-dark)',
      }}
    >
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="rounded-sm p-1 transition-colors hover:bg-[#E6F0FB] hover:opacity-90"
        aria-label={`Remove ${label} filter`}
        style={{ color: 'var(--nhs-dark)' }}
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  )
}

export default function CatalogueClient({ apps }: { apps: App[] }) {
  const searchParams = useSearchParams()
  const filterPanelId = useId()

  /** Applied supervision filter — drives the result list. */
  const [supervision, setSupervision] = useState<string[]>([])

  /**
   * Draft supervision filter — edited inside the panel. Applied only when the
   * user clicks Apply, matching GOV.UK's filter-panel submit interaction.
   */
  const [draftSupervision, setDraftSupervision] = useState<string[]>([])

  /** Panel starts collapsed (`aria-expanded=false`), same as GOV.UK. */
  const [filtersOpen, setFiltersOpen] = useState(false)

  const liveRegion = useRef<HTMLDivElement>(null)

  /** Legacy `?condition=` links: jump to that condition's section. */
  useEffect(() => {
    const c = parseBrowseConditionParam(searchParams.get('condition'))
    if (c === 'all') return
    document.getElementById(`condition-${c}`)?.scrollIntoView()
  }, [searchParams])

  const toggleDraftSupervision = (id: string) => {
    setDraftSupervision(prev => (prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]))
  }

  const toggleFilters = () => {
    if (filtersOpen) {
      setFiltersOpen(false)
    } else {
      // Sync draft from applied so reopening shows the current selection.
      setDraftSupervision(supervision)
      setFiltersOpen(true)
    }
  }

  const applyFilters = (e?: FormEvent) => {
    e?.preventDefault()
    setSupervision(draftSupervision)
    setFiltersOpen(false)
  }

  const clearAllFilters = () => {
    setSupervision([])
    setDraftSupervision([])
  }

  const activeFilters = supervision.map(s => ({
    label: supervisionLabels[s] ?? s,
    clear: () => {
      const next = supervision.filter(id => id !== s)
      setSupervision(next)
      setDraftSupervision(next)
    },
  }))

  /**
   * One section per condition. Conditions with products come first; the order is
   * based on all apps (not the filtered ones) so sections don't jump when filtering.
   */
  const sections = useMemo(() => {
    const built = conditionSections.map(c => {
      const all = apps.filter(app => appMatchesCondition(app, c.id))
      const matching = all
        .filter(app => supervision.length === 0 || supervision.includes(app.supervision_model))
        .sort((a, b) => a.app_name.localeCompare(b.app_name))
      return {
        ...c,
        hasProducts: all.length > 0,
        onStore: matching.filter(app => !isMarketPreview(app)),
        notOnStore: matching.filter(app => isMarketPreview(app)),
      }
    })
    return [...built.filter(s => s.hasProducts), ...built.filter(s => !s.hasProducts)]
  }, [apps, supervision])

  const resultCount = useMemo(
    () => apps.filter(app => supervision.length === 0 || supervision.includes(app.supervision_model)).length,
    [apps, supervision],
  )
  const resultText = `${resultCount.toLocaleString()} ${resultCount === 1 ? 'product' : 'products'}`
  const resultSummary = `Showing ${resultCount} of ${apps.length} products`

  return (
    <div className="nhsuk-width-container">
      <PageBreadcrumb
        items={[
          { label: 'Product catalogue', href: '/catalogue' },
          { label: 'Digital therapeutics' },
        ]}
      />

      <div className="nhsuk-main-wrapper nhsuk-main-wrapper--s">
        <h1 className="nhsuk-heading-xl">Digital therapeutics</h1>

        {/* NHS layout: navigation and filter in a one-third column, results in a two-thirds column. */}
        <div className="nhsuk-grid-row">
          <div className="nhsuk-grid-column-one-third">
            {/*
              Condition navigation — the NHS Contents list, each item an in-page
              link to that condition's section on the right.
              [Provenance: NHS] service-manual.nhs.uk/design-system/components/contents-list
            */}
            <nav className="nhsuk-contents-list hs-condition-nav" role="navigation" aria-labelledby={`${filterPanelId}-nav-heading`}>
              <h2 id={`${filterPanelId}-nav-heading`} className="nhsuk-heading-s nhsuk-u-margin-bottom-3">
                Product list
              </h2>
              <ol className="nhsuk-contents-list__list">
                {sections.map(s => (
                  <li key={s.id} className="nhsuk-contents-list__item">
                    <a className="nhsuk-contents-list__link" href={`#${s.anchor}`}>
                      {s.label}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            {/*
              Filter panel. Collapsed behind a "Filter" toggle at every width
              (GOV.UK finder interaction); closed by default.
            */}
            <div className="hs-filter-panel">
              <div className="hs-filter-panel__header">
                <button
                  type="button"
                  id={`${filterPanelId}-button`}
                  className="hs-filter-panel__button"
                  aria-expanded={filtersOpen}
                  aria-controls={`${filterPanelId}-content`}
                  onClick={toggleFilters}
                >
                  <span className="hs-filter-panel__button-inner">Filter</span>
                </button>
              </div>

              <div
                id={`${filterPanelId}-content`}
                className={`hs-filter-panel__content${filtersOpen ? ' hs-filter-panel__content--open' : ''}`}
              >
                <form onSubmit={applyFilters}>
                  <FilterSection title="Supervision model" open>
                    <fieldset className="nhsuk-fieldset">
                      <legend className="nhsuk-u-visually-hidden">Supervision model</legend>
                      <div className="nhsuk-checkboxes nhsuk-checkboxes--small">
                        {supervisionOptions.map(o => (
                          <div key={o.id} className="nhsuk-checkboxes__item">
                            <input
                              id={`filter-supervision-${o.id}`}
                              className="nhsuk-checkboxes__input"
                              type="checkbox"
                              checked={draftSupervision.includes(o.id)}
                              onChange={() => toggleDraftSupervision(o.id)}
                            />
                            <label className="nhsuk-checkboxes__label" htmlFor={`filter-supervision-${o.id}`}>
                              {o.label}
                            </label>
                          </div>
                        ))}
                      </div>
                    </fieldset>
                  </FilterSection>

                  <div className="hs-filter-panel__actions">
                    <button type="submit" className="nhsuk-button nhsuk-u-margin-bottom-0">
                      Apply filters
                    </button>
                    {(draftSupervision.length > 0 || supervision.length > 0) && (
                      <button
                        type="button"
                        className="hs-filter-panel__clear"
                        onClick={clearAllFilters}
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </div>

            <ComparePanel
              condition={condition}
              conditionLabel={conditionOptions.find(o => o.id === condition)?.label ?? ''}
              allApps={apps}
            />
          </div>

          <div className="nhsuk-grid-column-two-thirds hs-catalogue-results">
            <p className="nhsuk-body-m" id={`${filterPanelId}-count`}>
              <strong>{resultText}</strong>
            </p>

            {activeFilters.length > 0 && (
              <div className="flex flex-wrap gap-2 nhsuk-u-margin-bottom-4">
                {activeFilters.map((f, i) => (
                  <FilterPill key={`${i}-${f.label}`} label={f.label} onRemove={f.clear} />
                ))}
              </div>
            )}

            <div ref={liveRegion} aria-live="polite" aria-atomic="true" className="sr-only">
              {resultSummary}
            </div>

            {sections.map(s => {
              const headingId = `${s.anchor}-heading`
              const hasMatches = s.onStore.length > 0 || s.notOnStore.length > 0
              return (
                <section
                  key={s.id}
                  id={s.anchor}
                  aria-labelledby={headingId}
                  className="hs-condition-section nhsuk-u-margin-bottom-7"
                >
                  <h2 id={headingId} className="nhsuk-heading-l">{s.label}</h2>

                  {!s.hasProducts ? (
                    // [Provenance: NHS] Inset text for the empty state.
                    <div className="nhsuk-inset-text nhsuk-u-margin-top-0">
                      <span className="nhsuk-u-visually-hidden">Information: </span>
                      <p className="nhsuk-u-font-weight-bold nhsuk-u-margin-bottom-1">Coming soon</p>
                      <p className="nhsuk-u-margin-bottom-0">
                        Products for this condition will be added to the catalogue soon.
                      </p>
                    </div>
                  ) : !hasMatches ? (
                    <div className="nhsuk-inset-text nhsuk-u-margin-top-0">
                      <span className="nhsuk-u-visually-hidden">Information: </span>
                      <p className="nhsuk-u-font-weight-bold nhsuk-u-margin-bottom-1">
                        No products match the selected supervision model
                      </p>
                      <button type="button" className="hs-filter-panel__clear" onClick={clearAllFilters}>
                        Clear filter
                      </button>
                    </div>
                  ) : (
                    <>
                      {s.onStore.length > 0 && (
                        <ul className="nhsuk-list">
                          {s.onStore.map(app => (
                            <ProductCard key={app.id} app={app} />
                          ))}
                        </ul>
                      )}
                      {s.notOnStore.length > 0 && (
                        <>
                          <h3 className="nhsuk-heading-m">Not on the Commissioning Store</h3>
                          <ul className="nhsuk-list">
                            {s.notOnStore.map(app => (
                              <ProductCard key={app.id} app={app} />
                            ))}
                          </ul>
                        </>
                      )}
                    </>
                  )}
                </section>
              )
            })}
            {filteredSorted.length === 0 ? (
              // [Provenance: NHS] Inset text for the empty state.
              <div className="nhsuk-inset-text">
                <span className="nhsuk-u-visually-hidden">Information: </span>
                <p className="nhsuk-u-font-weight-bold nhsuk-u-margin-bottom-1">No apps match your filters</p>
                <p className="nhsuk-u-margin-bottom-0">Try adjusting your filter criteria</p>
              </div>
            ) : (
              <>
                {onStore.length > 0 && (
                  <ul className="nhsuk-list">
                    {onStore.map((app) => (
                      <ProductCard key={app.id} app={app} condition={condition} />
                    ))}
                  </ul>
                )}
                {notOnStore.length > 0 && (
                  <section aria-labelledby="not-on-store-heading" className="nhsuk-u-margin-top-7">
                    <h2 id="not-on-store-heading" className="nhsuk-heading-l">
                      Not on the Commissioning Store
                    </h2>
                    <ul className="nhsuk-list">
                      {notOnStore.map((app) => (
                        <ProductCard key={app.id} app={app} condition={condition} />
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
