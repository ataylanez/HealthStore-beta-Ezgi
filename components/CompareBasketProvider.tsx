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
import { sanitizeListIds } from '@/lib/compareConditions'
import { useToast } from './ui/Toast'

/**
 * The comparison list: products saved from the catalogue, from any condition
 * and with no limit. The list page (/compare) groups them by condition, and a
 * comparison is made from up to four products of one condition
 * (see lib/compareConditions.ts).
 */
const LS_KEY = 'healthstore-compare-basket'

function readStoredIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

type CompareBasketContextValue = {
  ids: string[]
  count: number
  /** False until the list has been read from localStorage. */
  hydrated: boolean
  toggle: (id: string) => void
  add: (ids: string[]) => void
  remove: (id: string) => void
  removeMany: (ids: string[]) => void
  clear: () => void
  isInBasket: (id: string) => boolean
}

const CompareBasketContext = createContext<CompareBasketContextValue | null>(null)

export function CompareBasketProvider({
  allApps,
  children,
}: {
  allApps: App[]
  children: React.ReactNode
}) {
  const toast = useToast()
  const [ids, setIds] = useState<string[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    const stored = readStoredIds()
    if (stored.length > 0) {
      setIds(sanitizeListIds(stored, allApps))
    }
    setHydrated(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one-time hydrate from localStorage
  }, [])

  useEffect(() => {
    if (!hydrated) return
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(ids))
    } catch {
      /* ignore quota / private mode */
    }
  }, [ids, hydrated])

  const isInBasket = useCallback((id: string) => ids.includes(id), [ids])

  const toggle = useCallback(
    (id: string) => {
      if (ids.includes(id)) {
        setIds(prev => prev.filter(x => x !== id))
        toast.info('Removed from your comparison list.')
        return
      }
      if (!allApps.some(a => a.id === id)) return
      setIds(prev => (prev.includes(id) ? prev : [...prev, id]))
      toast.success('Added to your comparison list.')
    },
    [ids, allApps, toast],
  )

  /** Quietly add products (e.g. from a shared comparison link). */
  const add = useCallback(
    (next: string[]) => {
      setIds(prev => sanitizeListIds([...prev, ...next], allApps))
    },
    [allApps],
  )

  const remove = useCallback(
    (id: string) => {
      setIds(prev => prev.filter(x => x !== id))
      toast.info('Removed from your comparison list.')
    },
    [toast],
  )

  const removeMany = useCallback(
    (toRemove: string[]) => {
      if (toRemove.length === 0) return
      const previous = ids
      setIds(prev => prev.filter(x => !toRemove.includes(x)))
      const n = toRemove.length
      toast.info(`${n} product${n === 1 ? '' : 's'} removed from your comparison list.`, {
        action: { label: 'Undo', onClick: () => setIds(previous) },
      })
    },
    [ids, toast],
  )

  const clear = useCallback(() => {
    const previous = ids
    setIds([])
    // R7 UX-08: destructive one-click clear is recoverable via an Undo toast rather than a confirm dialog.
    if (previous.length > 0) {
      toast.info('Comparison list cleared.', {
        action: { label: 'Undo', onClick: () => setIds(previous) },
      })
    } else {
      toast.info('Comparison list cleared.')
    }
  }, [ids, toast])

  const value = useMemo(
    () => ({
      ids,
      count: ids.length,
      hydrated,
      toggle,
      add,
      remove,
      removeMany,
      clear,
      isInBasket,
    }),
    [ids, hydrated, toggle, add, remove, removeMany, clear, isInBasket],
  )

  return (
    <CompareBasketContext.Provider value={value}>{children}</CompareBasketContext.Provider>
  )
}

export function useCompareBasket() {
  const ctx = useContext(CompareBasketContext)
  if (!ctx) {
    throw new Error('useCompareBasket must be used within CompareBasketProvider')
  }
  return ctx
}
