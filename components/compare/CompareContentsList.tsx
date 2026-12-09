'use client'

import { useEffect, useState } from 'react'
import type { CompareNavItem } from '@/lib/compareNarrativeContent'

/** Distance from the viewport top at which a section counts as "being read". */
const ACTIVE_OFFSET_PX = 120

/**
 * In-page contents list for the comparison tool — the NHS Contents list with
 * jump links to sections on the same page. The section currently being read is
 * marked current (aria-current="location") but stays a link, because on a
 * single page it is still a useful target.
 * [Provenance: NHS] service-manual.nhs.uk/design-system/components/contents-list
 */
export default function CompareContentsList({ items }: { items: CompareNavItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? '')

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      let current = items[0]?.id ?? ''
      for (const item of items) {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= ACTIVE_OFFSET_PX) current = item.id
      }
      // At the bottom of the page the last short section may never reach the offset.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = items[items.length - 1]?.id ?? current
      }
      setActiveId(current)
    }
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [items])

  if (items.length === 0) return null

  return (
    <nav className="nhsuk-contents-list" role="navigation" aria-label="Comparison sections">
      <h2 className="nhsuk-u-visually-hidden">Contents</h2>
      <ol className="nhsuk-contents-list__list">
        {items.map((item) => {
          const isActive = item.id === activeId
          return (
            <li
              key={item.id}
              className={`nhsuk-contents-list__item${isActive ? ' nhsuk-contents-list__item--current' : ''}`}
            >
              <a
                className="nhsuk-contents-list__link"
                href={`#${item.id}`}
                aria-current={isActive ? 'location' : undefined}
                onClick={() => setActiveId(item.id)}
              >
                {item.label}
              </a>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
