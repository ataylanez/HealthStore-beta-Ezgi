import type { App } from '@/lib/data'
import { appConditionTags, MAX_COMPARE } from '@/lib/compareConditions'

/**
 * Products picked for comparison, one list per condition (the catalogue's
 * condition filter). Each list holds at most MAX_COMPARE products, all tagged
 * with that condition, so a comparison is always one condition.
 */
export type CompareSelection = {
  byCondition: Record<string, string[]>
  /** The condition changed most recently: where the nav and /compare send you. */
  latest: string | null
}

export const EMPTY_SELECTION: CompareSelection = { byCondition: {}, latest: null }

export function selectionFor(sel: CompareSelection, condition: string): string[] {
  return sel.byCondition[condition] ?? []
}

function withList(sel: CompareSelection, condition: string, list: string[]): CompareSelection {
  const byCondition = { ...sel.byCondition }
  if (list.length > 0) byCondition[condition] = list
  else delete byCondition[condition]
  const latest = list.length > 0 ? condition : sel.latest === condition ? null : sel.latest
  return { byCondition, latest }
}

function belongs(app: App | undefined, condition: string): app is App {
  return !!app && appConditionTags(app).includes(condition)
}

/** Add a product; refused (unchanged) when full, already there, or not of this condition. */
export function addTo(sel: CompareSelection, condition: string, id: string, allApps: App[]): CompareSelection {
  const list = selectionFor(sel, condition)
  if (list.includes(id) || list.length >= MAX_COMPARE) return sel
  if (!belongs(allApps.find(a => a.id === id), condition)) return sel
  return withList(sel, condition, [...list, id])
}

export function removeFrom(sel: CompareSelection, condition: string, id: string): CompareSelection {
  const list = selectionFor(sel, condition)
  if (!list.includes(id)) return sel
  return withList(sel, condition, list.filter(x => x !== id))
}

export function clearCondition(sel: CompareSelection, condition: string): CompareSelection {
  return withList(sel, condition, [])
}

/** Replace a condition's list (e.g. from a shared comparison link), cleaned. */
export function setCondition(sel: CompareSelection, condition: string, ids: string[], allApps: App[]): CompareSelection {
  let next = clearCondition(sel, condition)
  for (const id of ids) next = addTo(next, condition, id, allApps)
  return next
}

/** Clean stored data: drop unknown ids, wrong-condition ids, duplicates and overflow. */
export function sanitizeSelection(raw: unknown, allApps: App[]): CompareSelection {
  if (!raw || typeof raw !== 'object') return EMPTY_SELECTION
  const r = raw as { byCondition?: unknown; latest?: unknown }
  let sel = EMPTY_SELECTION
  if (r.byCondition && typeof r.byCondition === 'object') {
    for (const [condition, ids] of Object.entries(r.byCondition as Record<string, unknown>)) {
      if (!Array.isArray(ids)) continue
      sel = setCondition(sel, condition, ids.filter((x): x is string => typeof x === 'string'), allApps)
    }
  }
  const latest = typeof r.latest === 'string' && sel.byCondition[r.latest] ? r.latest : Object.keys(sel.byCondition).at(-1) ?? null
  return { ...sel, latest }
}

/** The catalogue filtered to a condition, where its compare panel lives. */
export function catalogueConditionHref(condition: string | null | undefined): string {
  return condition
    ? `/catalogue/digital-therapeutics?condition=${encodeURIComponent(condition)}`
    : '/catalogue/digital-therapeutics'
}

/** A comparison of these products (shareable). */
export function comparisonHref(ids: string[], section = 'product-summary'): string {
  return `/compare?ids=${ids.map(encodeURIComponent).join(',')}&section=${encodeURIComponent(section)}`
}
