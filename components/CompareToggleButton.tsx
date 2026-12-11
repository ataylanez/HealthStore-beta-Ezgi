'use client'

import { GitCompare } from 'lucide-react'
import { useCompareBasket } from '@/components/CompareBasketProvider'
import { Button, type ButtonSize } from '@/components/ui/Button'

/** Matches `.badge-teal` (e.g. Self-management supervision badge). */
export function CompareToggleButton({
  appId,
  className = '',
  size = 'none',
  /** PDP hero: no border ring (catalogue cards keep bordered style). */
  borderless = false,
  /** Solid NHS grey-1 button (white text, black press shadow) — PDP hero next to Express interest. */
  solid = false,
}: {
  appId: string
  /** e.g. `sm:col-span-1 w-full` for catalogue card grid */
  className?: string
  size?: ButtonSize
  borderless?: boolean
  solid?: boolean
}) {
  /** The comparison list takes products from any condition, so this never blocks. */
  const { toggle, isInBasket } = useCompareBasket()
  const added = isInBasket(appId)

  /* nhsuk-colour("grey-1") fill, nhsuk-colour("black") press shadow, nhsuk-colour("white") text. */
  const solidClasses =
    'bg-[#4C6272] text-white shadow-[0_4px_0_#212B32] hover:bg-[#425563] active:shadow-none'

  return (
    <Button
      variant={solid ? 'primary' : 'toggle'}
      pressed={added}
      borderless={borderless}
      size={size}
      aria-pressed={added}
      onClick={() => toggle(appId)}
      className={`${solid ? solidClasses : ''} ${size === 'none' ? 'py-4 hs-text-label' : ''} ${className}`}
    >
      <span className="inline-flex items-center justify-center gap-2">
        {added ? (
          'Remove from comparison list'
        ) : (
          <>
            <GitCompare className="w-4 h-4 shrink-0" aria-hidden />
            Add to comparison list
          </>
        )}
      </span>
    </Button>
  )
}
