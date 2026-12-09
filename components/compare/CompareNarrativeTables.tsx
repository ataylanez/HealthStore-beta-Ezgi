'use client'

import Link from 'next/link'
import type { App } from '@/lib/data'
import { CHECK_WITH_SUPPLIER } from '@/lib/data'
import { isMarketPreview } from '@/lib/marketPreview'
import { formatConditionLabels } from '@/lib/compareConditions'
import {
  COMPARE_TABLE_SECTIONS,
  type CompareCell,
  type CompareTableRowDef,
  type CompareTableSectionDef,
} from '@/lib/compareNarrativeContent'

/**
 * Comparison body — one section per narrative area, each comparison question
 * rendered as its own small NHS table with products as rows (Product | Answer).
 * Tables grow downwards as products are added, so the layout holds at any
 * basket size and at phone width without horizontal scroll.
 * (Pattern after GOV.UK "Find and compare schools"; NHS table component:
 * service-manual.nhs.uk/design-system/components/table)
 *
 * Section ids match COMPARE_NAV_ITEMS so the side contents list can jump to them.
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
  onClear,
}: {
  apps: App[]
  sharedTags: string[]
  onRemove?: (id: string) => void
  onClear?: () => void
}) {
  return (
    <section id="your-products" aria-labelledby="your-products-heading" className="hs-compare-section">
      <h2 id="your-products-heading" className="nhsuk-heading-l">
        Your products
      </h2>
      <p className="nhsuk-body">
        <strong>Compared condition{sharedTags.length > 1 ? 's' : ''}:</strong>{' '}
        {sharedTags.length > 0 ? formatConditionLabels(sharedTags) : 'None'}
      </p>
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
      {onClear ? (
        <button type="button" onClick={onClear} className="hs-compare-clear-all min-h-[44px]">
          Clear all
        </button>
      ) : null}
    </section>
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

function CompareSectionBlock({ section, apps }: { section: CompareTableSectionDef; apps: App[] }) {
  const headingId = `${section.id}-heading`
  return (
    <section id={section.id} aria-labelledby={headingId} className="hs-compare-section">
      <h2 id={headingId} className="nhsuk-heading-l">
        {section.caption}
      </h2>
      {section.rows.map((row) => (
        <CompareRowTable key={row.key} row={row} apps={apps} />
      ))}
    </section>
  )
}

function CompareNextSteps({ apps }: { apps: App[] }) {
  return (
    <section id="next-steps" aria-labelledby="next-steps-heading" className="hs-compare-section">
      <h2 id="next-steps-heading" className="nhsuk-heading-l">
        Next steps
      </h2>
      <div className="nhsuk-card hs-compare-further">
        <div className="hs-compare-further__band">
          <h3 className="nhsuk-heading-s nhsuk-u-margin-bottom-0">Further information</h3>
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
                {!isMarketPreview(app) ? (
                  <div className="nhsuk-summary-list__row">
                    <dt className="nhsuk-summary-list__key">Express interest</dt>
                    <dd className="nhsuk-summary-list__value">
                      <Link href={`/apps/${app.slug}/express-interest`} className="nhsuk-link">
                        Express interest in {app.app_name}
                      </Link>
                    </dd>
                  </div>
                ) : null}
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
    </section>
  )
}

export default function CompareNarrativeTables({
  selected,
  sharedTags,
  onRemove,
  onClear,
}: {
  selected: App[]
  sharedTags: string[]
  onRemove?: (id: string) => void
  onClear?: () => void
}) {
  return (
    <div className="hs-compare-tables">
      <CompareProductsSection apps={selected} sharedTags={sharedTags} onRemove={onRemove} onClear={onClear} />
      {COMPARE_TABLE_SECTIONS.map((section) => (
        <CompareSectionBlock key={section.id} section={section} apps={selected} />
      ))}
      <CompareNextSteps apps={selected} />
    </div>
  )
}
