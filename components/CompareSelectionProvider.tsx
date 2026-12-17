'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { App } from '@/lib/data'
import {
  addTo,
  clearCondition,
  EMPTY_SELECTION,
  removeFrom,
  sanitizeSelection,
  selectionFor,
  setCondition,
  type CompareSelection,
} from '@/lib/compareSelection'
import { MAX_COMPARE } from '@/lib/compareConditions'
import { useToast } from './ui/Toast'

/**
 * Products picked for comparison from the catalogue's compare panel: one list
 * per condition, up to MAX_COMPARE each (see lib/compareSelection.ts). Kept in
 * localStorage so a selection survives changing the filter or reloading.
 */
const LS_KEY = 'healthstore-compare-selection'
/** The earlier unlimited comparison list; removed on first load. */
const LEGACY_LS_KEY = 'healthstore-compare-basket'

type CompareSelectionContextValue = {
  /** False until the selection has been read from localStorage. */
  hydrated: boolean
  /** The condition changed most recently, or null when nothing is selected. */
  latestCondition: string | null
  selectionFor: (condition: string) => string[]
  isSelected: (condition: string, id: string) => boolean
  isFull: (condition: string) => boolean
  toggle: (condition: string, id: string) => void
  remove: (condition: string, id: string) => void
  clear: (condition: string) => void
  /** Quietly replace a condition's list (e.g. from a shared comparison link). */
  replace: (condition: string, ids: string[]) => void
}

const CompareSelectionContext = createContext<CompareSelectionContextValue | null>(null)

export function CompareSelectionProvider({
  allApps,
  children,
}: {
  allApps: App[]
  children: React.ReactNode
}) {
  const toast = useToast()
  const [sel, setSel] = useState<CompareSelection>(EMPTY_SELECTION)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_LS_KEY)
      const raw = localStorage.getItem(LS_KEY)
      if (raw) setSel(sanitizeSelection(JSON.parse(raw), allApps))
    } catch {
      /* ignore bad JSON / private mode */
    }
    setHydrated(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-time hydrate from localStorage
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(sel))
    } catch {
      /* ignore quota / private mode */
    }
  }, [sel, hydrated])

  const listFor = useCallback((condition: string) => selectionFor(sel, condition), [sel])
  const isSelected = useCallback(
    (condition: string, id: string) => selectionFor(sel, condition).includes(id),
    [sel],
  )
  const isFull = useCallback(
    (condition: string) => selectionFor(sel, condition).length >= MAX_COMPARE,
    [sel],
  )

  const toggle = useCallback(
    (condition: string, id: string) => {
      if (selectionFor(sel, condition).includes(id)) {
        setSel(removeFrom(sel, condition, id))
        return
      }
      const next = addTo(sel, condition, id, allApps)
      if (next === sel) {
        toast.info(`You can compare up to ${MAX_COMPARE} products.`)
        return
      }
      setSel(next)
    },
    [sel, allApps, toast],
  )

  const remove = useCallback(
    (condition: string, id: string) => setSel(prev => removeFrom(prev, condition, id)),
    [],
  )

  const clear = useCallback(
    (condition: string) => {
      const previous = sel
      if (selectionFor(previous, condition).length === 0) return
      setSel(clearCondition(previous, condition))
      // R7 UX-08: destructive one-click clear is recoverable via an Undo toast rather than a confirm dialog.
      toast.info('Comparison selection cleared.', {
        action: { label: 'Undo', onClick: () => setSel(previous) },
      })
    },
    [sel, toast],
  )

  const replace = useCallback(
    (condition: string, ids: string[]) => setSel(prev => setCondition(prev, condition, ids, allApps)),
    [allApps],
  )

  const value = useMemo(
    () => ({
      hydrated,
      latestCondition: sel.latest,
      selectionFor: listFor,
      isSelected,
      isFull,
      toggle,
      remove,
      clear,
      replace,
    }),
    [hydrated, sel.latest, listFor, isSelected, isFull, toggle, remove, clear, replace],
  )

  return (
    <CompareSelectionContext.Provider value={value}>{children}</CompareSelectionContext.Provider>
  )
}

export function useCompareSelection() {
  const ctx = useContext(CompareSelectionContext)
  if (!ctx) {
    throw new Error('useCompareSelection must be used within CompareSelectionProvider')
  }
  return ctx
}
