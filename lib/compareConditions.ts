import type { App } from '@/lib/data'
import conditionsJson from '@/content/conditions/conditions.json'

const CONDITION_LABEL = new Map(
  (conditionsJson as { id: string; label: string }[]).map(c => [c.id, c.label]),
)

export function appConditionTags(app: App): string[] {
  return Array.isArray(app.condition_tags) ? app.condition_tags : []
}

/** Tags common to every app in the list (non-empty ⇒ valid same-condition comparison). */
export function sharedConditionTags(apps: App[]): string[] {
  if (apps.length === 0) return []
  let s = new Set(appConditionTags(apps[0]))
  for (let i = 1; i < apps.length; i++) {
    const next = new Set(appConditionTags(apps[i]))
    s = new Set([...s].filter(t => next.has(t)))
  }
  return [...s]
}

export function canAddToSelection(selectedApps: App[], candidate: App): boolean {
  return sharedConditionTags([...selectedApps, candidate]).length > 0
}

/** Keep order; drop ids that break the shared-condition rule or unknown apps. */
export function sanitizeIdsForCompare(ids: string[], allApps: App[]): string[] {
  const out: string[] = []
  for (const id of ids) {
    if (out.length >= MAX_COMPARE) break
    const app = allApps.find(a => a.id === id)
    if (!app) continue
    if (out.length === 0) {
      out.push(id)
      continue
    }
    const current = out.map(i => allApps.find(a => a.id === i)!).filter(Boolean) as App[]
    if (canAddToSelection(current, app)) out.push(id)
  }
  return out
}

export function formatConditionLabels(tagIds: string[]): string {
  return tagIds.map(id => CONDITION_LABEL.get(id) ?? id).join(', ')
}

/** Most products a single comparison can hold. */
export const MAX_COMPARE = 4
/** Fewest products that make a comparison. */
export const MIN_COMPARE = 2

/**
 * The comparison list (basket) holds products from any condition, with no
 * limit. Keep order; drop unknown ids and duplicates.
 */
export function sanitizeListIds(ids: string[], allApps: App[]): string[] {
  const known = new Set(allApps.map(a => a.id))
  const out: string[] = []
  for (const id of ids) {
    if (known.has(id) && !out.includes(id)) out.push(id)
  }
  return out
}

export type ConditionGroup = { id: string; label: string; apps: App[] }

const CONDITION_ORDER = new Map(
  (conditionsJson as { id: string }[]).map((c, i) => [c.id, i]),
)

/**
 * Group products by condition for the comparison list. A product with several
 * condition tags appears under each of them. Groups follow the order of
 * conditions.json (unknown tags last); empty conditions are left out.
 */
export function groupByCondition(apps: App[]): ConditionGroup[] {
  const groups = new Map<string, App[]>()
  for (const app of apps) {
    for (const tag of appConditionTags(app)) {
      const list = groups.get(tag) ?? []
      if (!list.includes(app)) list.push(app)
      groups.set(tag, list)
    }
  }
  return [...groups.entries()]
    .sort(
      ([a], [b]) =>
        (CONDITION_ORDER.get(a) ?? Number.MAX_SAFE_INTEGER) -
        (CONDITION_ORDER.get(b) ?? Number.MAX_SAFE_INTEGER),
    )
    .map(([id, list]) => ({ id, label: CONDITION_LABEL.get(id) ?? id, apps: list }))
}
