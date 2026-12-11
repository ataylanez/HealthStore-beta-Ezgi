import { Suspense } from 'react'
import { getAllApps } from '@/lib/data'
import { resolveCompareSection } from '@/lib/compareNarrativeContent'
import { formatConditionLabels } from '@/lib/compareConditions'
import CompareClient from './CompareClient'

/** Without ?ids= the page is the comparison list (one condition per page); with them, the tab title names the section on view. */
export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ section?: string | string[]; ids?: string | string[]; condition?: string | string[] }>
}) {
  const { section, ids, condition } = await searchParams
  if (!ids) {
    const c = Array.isArray(condition) ? condition[0] : condition
    const prefix = c ? `${formatConditionLabels([c])} — ` : ''
    return { title: `${prefix}Your comparison list — Comparison tool — NHS HealthStore` }
  }
  const active = resolveCompareSection(Array.isArray(section) ? section[0] : section)
  return { title: `${active.label} — Comparison tool — NHS HealthStore` }
}

function CompareSkeleton() {
  const bar = (width: number | string, height = 16, mb = 12) => (
    <div style={{ height, width, background: 'var(--border)', borderRadius: 4, marginBottom: mb }} />
  )
  return (
    <div className="nhsuk-width-container" aria-hidden>
      <div className="nhsuk-u-padding-top-4">{bar(160, 14)}</div>
      <div className="nhsuk-main-wrapper nhsuk-main-wrapper--s">
        <div className="nhsuk-grid-row">
          <div className="nhsuk-grid-column-one-third">
            {[...Array(7)].map((_, i) => (
              <div key={i}>{bar('70%', 14, 20)}</div>
            ))}
          </div>
          <div className="nhsuk-grid-column-two-thirds">
            {bar(200, 20)}
            {bar(280, 40, 24)}
            {bar('90%', 18, 32)}
            {bar(180, 28, 16)}
            {[...Array(3)].map((_, i) => (
              <div key={i}>{bar('100%', 44, 4)}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function ComparePage() {
  const allApps = getAllApps()
  return (
    <Suspense fallback={<CompareSkeleton />}>
      <CompareClient allApps={allApps} />
    </Suspense>
  )
}
