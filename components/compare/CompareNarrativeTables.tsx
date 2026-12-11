'use client'

import Link from 'next/link'
import type { App } from '@/lib/data'
import { CHECK_WITH_SUPPLIER } from '@/lib/data'
import { formatConditionLabels } from '@/lib/compareConditions'
import {
  COMPARE_TABLE_SECTIONS,
  type CompareCell,
  type CompareTableRowDef,
} from '@/lib/compareNarrativeContent'

/**
 * Comparison body — shows one section at a time (chosen from the side contents
 * list via ?section=). Each comparison question is its own small NHS table with
 * products as rows (Product | Answer).
 * Tables grow downwards as products are added, so the layout holds at any
 * basket size and at phone width without horizontal scroll.
 * (Pattern after GOV.UK "Find and compare schools"; NHS table component:
 * service-manual.nhs.uk/design-system/components/table)
 *
 * The section title is the page H1 (rendered by CompareClient with id
 * COMPARE_SECTION_HEADING_ID), so blocks here carry no heading of their own.
 * Content resolves narrative-first via lib/compareNarrativeContent.ts.
 */

function CellContent({ cell }: { cell: CompareCell }) {
  if (cell.kind === 'tag') {
    return <strong className={`nhsuk-tag nhsuk-tag--${cell.colour}`} style={{ whiteSpace: 'nowrap' }}>{cell.label}</strong>
  }
  if (cell.kind === 'status_detail') {
    if (!cell.detail) {
      return <span className="nhsuk-u-secondary-text-colour">{cell.status}</span>
    }
    return <>{cell.detail}</>
  }
  if (cell.kind === 'link') {
    return (
      <Link href={cell.href} className="nhsuk-link">
        {cell.label}
      </Link>
    )
  }
  if (cell.missing) {
    return <span className="nhsuk-u-secondary-text-colour">{cell.text}</span>
  }
  if (cell.text.includes('\n')) {
    return (
      <>
        {cell.text.split('\n').map((line, i) => (
          <span key={i}>
            {i > 0 ? <br /> : null}
            {line}
          </span>
        ))}
      </>
    )
  }
  return <>{cell.text}</>
}

function supplierOf(app: App): string {
  return typeof app.supplier_name === 'string' ? app.supplier_name.trim() : ''
}

function SupplierValue({ app }: { app: App }) {
  const supplier = supplierOf(app)
  return supplier ? <>{supplier}</> : <span className="nhsuk-u-secondary-text-colour">{CHECK_WITH_SUPPLIER}</span>
}

function CompareProductsSection({
  apps,
  sharedTags,
  onRemove,
  changeHref,
}: {
  apps: App[]
  sharedTags: string[]
  onRemove?: (id: string) => void
  /** Back to this condition in the comparison list, to choose other products. */
  changeHref?: string
}) {
  return (
    <div className="nhsuk-card hs-compare-further hs-compare-products">
      <div className="hs-compare-further__band">
        <h2 className="nhsuk-heading-s nhsuk-u-margin-bottom-0">Products you&apos;re comparing</h2>
      </div>
      <div className="nhsuk-card__content">
        <div className="hs-compare-products__bar">
          <p className="nhsuk-body nhsuk-u-margin-bottom-0">
            <strong>Compared condition{sharedTags.length > 1 ? 's' : ''}:</strong>{' '}
            {sharedTags.length > 0 ? formatConditionLabels(sharedTags) : 'None'}
          </p>
          {changeHref ? (
            <Link href={changeHref} className="nhsuk-link nhsuk-link--no-visited-state">
              Change products<span className="nhsuk-u-visually-hidden"> in this comparison</span>
            </Link>
          ) : null}
        </div>
        <table className="nhsuk-table">
          <caption className="nhsuk-u-visually-hidden">Products in this comparison</caption>
          <thead className="nhsuk-table__head">
            <tr className="nhsuk-table__row">
              <th scope="col" className="nhsuk-table__header">
                Product
              </th>
              <th scope="col" className="nhsuk-table__header">
                Supplier
              </th>
              {onRemove ? (
                <th scope="col" className="nhsuk-table__header">
                  <span className="nhsuk-u-visually-hidden">Action</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody className="nhsuk-table__body">
            {apps.map((app) => (
              <tr key={app.id} className="nhsuk-table__row">
                <th scope="row" className="nhsuk-table__header">
                  {app.app_name}
                </th>
                <td className="nhsuk-table__cell">
                  <SupplierValue app={app} />
                </td>
                {onRemove ? (
                  <td className="nhsuk-table__cell hs-compare-action">
                    <button
                      type="button"
                      onClick={() => onRemove(app.id)}
                      className="hs-link-button"
                      aria-label={`Remove ${app.app_name} from the comparison`}
                    >
                      Remove
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CompareRowTable({ row, apps }: { row: CompareTableRowDef; apps: App[] }) {
  return (
    <table className="nhsuk-table" id={`compare-${row.key}`}>
      <caption className="nhsuk-table__caption nhsuk-table__caption--s">{row.label}</caption>
      <thead className="nhsuk-table__head nhsuk-u-visually-hidden">
        <tr className="nhsuk-table__row">
          <th scope="col" className="nhsuk-table__header">
            Product
          </th>
          <th scope="col" className="nhsuk-table__header">
            {row.label}
          </th>
        </tr>
      </thead>
      <tbody className="nhsuk-table__body">
        {apps.map((app) => (
          <tr key={app.id} className="nhsuk-table__row">
            <th scope="row" className="nhsuk-table__header">
              {app.app_name}
            </th>
            <td className="nhsuk-table__cell hs-compare-value">
              <CellContent cell={row.getCell(app)} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function CompareNextSteps({ apps }: { apps: App[] }) {
  return (
    <div className="nhsuk-card hs-compare-further">
      <div className="hs-compare-further__band">
        <h2 className="nhsuk-heading-s nhsuk-u-margin-bottom-0">Further information</h2>
      </div>
      <div className="nhsuk-card__content">
        {apps.map((app) => (
          <div key={app.id} className="hs-compare-further__product">
            <h3 className="nhsuk-heading-m">{app.app_name}</h3>
            <dl className="nhsuk-summary-list">
              <div className="nhsuk-summary-list__row">
                <dt className="nhsuk-summary-list__key">Product page</dt>
                <dd className="nhsuk-summary-list__value">
                  <Link href={`/apps/${app.slug}`} className="nhsuk-link">
                    View {app.app_name}&apos;s product page
                  </Link>
                </dd>
              </div>
              <div className="nhsuk-summary-list__row">
                <dt className="nhsuk-summary-list__key">Supplier</dt>
                <dd className="nhsuk-summary-list__value">
                  <SupplierValue app={app} />
                </dd>
              </div>
            </dl>
          </div>
        ))}
      </div>
    </div>
  )
}

export const COMPARE_SECTION_HEADING_ID = 'compare-section-heading'

export default function CompareNarrativeTables({
  activeId,
  selected,
  sharedTags,
  onRemove,
  changeHref,
}: {
  /** Section to show — an id from COMPARE_NAV_ITEMS. */
  activeId: string
  selected: App[]
  sharedTags: string[]
  /** Takes a product out of this comparison (it stays in the list). */
  onRemove?: (id: string) => void
  changeHref?: string
}) {
  const tableSection = COMPARE_TABLE_SECTIONS.find((s) => s.id === activeId)
  return (
    <section id={activeId} aria-labelledby={COMPARE_SECTION_HEADING_ID} className="hs-compare-tables">
      {activeId === 'product-summary' ? (
        <CompareProductsSection apps={selected} sharedTags={sharedTags} onRemove={onRemove} changeHref={changeHref} />
      ) : null}
      {tableSection?.rows.map((row) => <CompareRowTable key={row.key} row={row} apps={selected} />)}
      {activeId === 'next-steps' ? <CompareNextSteps apps={selected} /> : null}
    </section>
  )
}
