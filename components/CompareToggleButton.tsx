'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { GitCompare } from 'lucide-react'
import { useCompareSelection } from '@/components/CompareSelectionProvider'
import { Button, type ButtonSize } from '@/components/ui/Button'
import { compareConditionKey, formatConditionLabels, MAX_COMPARE } from '@/lib/compareConditions'
import { catalogueConditionHref } from '@/lib/compareSelection'
import { isVisibleCondition } from '@/lib/visibleConditions'

/**
 * Product page: "Compare with other {Condition} products". Picks this product
 * for its first catalogue condition and opens the catalogue filtered to that
 * condition, where the compare panel is. Comparisons are one condition only.
 */
export function CompareToggleButton({
  appId,
  conditionTags,
  className = '',
  size = 'none',
  /** PDP hero: no border ring. */
  borderless = false,
  /** Solid NHS grey-1 button (white text, black press shadow) — PDP hero next to Get in touch. */
  solid = false,
}: {
  appId: string
  conditionTags: string[]
  className?: string
  size?: ButtonSize
  borderless?: boolean
  solid?: boolean
}) {
  const router = useRouter()
  const { hydrated, isSelected, isFull, toggle } = useCompareSelection()

  const condition = conditionTags.map(compareConditionKey).find(isVisibleCondition)
  if (!condition) return null

  const label = formatConditionLabels([condition])
  const href = catalogueConditionHref(condition)
  const selected = hydrated && isSelected(condition, appId)
  const full = hydrated && !selected && isFull(condition)

  /* nhsuk-colour("grey-1") fill, nhsuk-colour("black") press shadow, nhsuk-colour("white") text. */
  const solidClasses =
    'bg-[#4C6272] text-white shadow-[0_4px_0_#212B32] hover:bg-[#425563] active:shadow-none'

  if (selected || full) {
    return (
      <p className="nhsuk-body-s nhsuk-u-margin-bottom-0">
        {selected
          ? 'Selected for comparison. '
          : `You have already selected ${MAX_COMPARE} ${label} products to compare. `}
        <Link href={href} className="nhsuk-link nhsuk-link--no-visited-state">
          {selected ? `View your ${label} comparison` : 'Change your selection'}
        </Link>
      </p>
    )
  }

  return (
    <Button
      variant={solid ? 'primary' : 'toggle'}
      borderless={borderless}
      size={size}
      onClick={() => {
        toggle(condition, appId)
        router.push(href)
      }}
      className={`${solid ? solidClasses : ''} ${size === 'none' ? 'py-4 hs-text-label' : ''} ${className}`}
    >
      <span className="inline-flex items-center justify-center gap-2">
        <GitCompare className="w-4 h-4 shrink-0" aria-hidden />
        Compare with other {label} products
      </span>
    </Button>
  )
}
