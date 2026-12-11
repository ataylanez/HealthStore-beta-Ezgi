'use client'

import Link from 'next/link'
import type { CompareNavItem } from '@/lib/compareNarrativeContent'

/**
 * Contents list for the comparison tool — the NHS Contents list. Each item
 * shows one section of the comparison on its own (?section=), so it behaves
 * like a set of pages within the single tool. The current section is plain
 * bold text (NHS `nhsuk-contents-list__current`), as on the product pages
 * (components/PdpSectionNav.tsx).
 * [Provenance: NHS] service-manual.nhs.uk/design-system/components/contents-list
 */
export default function CompareContentsList({
  items,
  activeId,
  hrefFor,
  label = 'Comparison sections',
}: {
  items: CompareNavItem[]
  activeId: string
  hrefFor: (id: string) => string
  /** Accessible name for the nav landmark. */
  label?: string
}) {
  if (items.length === 0) return null

  return (
    <nav className="nhsuk-contents-list" role="navigation" aria-label={label}>
      <h2 className="nhsuk-u-visually-hidden">Contents</h2>
      <ol className="nhsuk-contents-list__list">
        {items.map((item) => {
          const isActive = item.id === activeId
          return (
            <li
              key={item.id}
              className={`nhsuk-contents-list__item${isActive ? ' nhsuk-contents-list__item--current' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              {isActive ? (
                <span className="nhsuk-contents-list__current">{item.label}</span>
              ) : (
                <Link className="nhsuk-contents-list__link" href={hrefFor(item.id)}>
                  {item.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
