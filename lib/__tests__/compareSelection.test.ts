import { describe, it, expect } from 'vitest'
import type { App } from '@/lib/data'
import {
  addTo,
  clearCondition,
  EMPTY_SELECTION,
  removeFrom,
  sanitizeSelection,
  selectionFor,
  setCondition,
} from '@/lib/compareSelection'

const app = (id: string, condition_tags: string[]): App => ({ id, app_name: id, condition_tags })
const all = [
  app('a', ['copd']),
  app('b', ['copd']),
  app('c', ['copd', 'pulmonary_rehab']),
  app('d', ['pulmonary_rehab']),
  app('h', ['cardiac_rehab']),
  app('i', ['cardiac_rehab']),
]

const pick = (...ids: string[]) => ids.reduce((s, id) => addTo(s, 'copd', id, all), EMPTY_SELECTION)

describe('compare selection', () => {
  it('adds up to three products and refuses a fourth', () => {
    const three = pick('a', 'b', 'c')
    expect(selectionFor(three, 'copd')).toEqual(['a', 'b', 'c'])
    expect(addTo(three, 'copd', 'd', all)).toBe(three)
  })

  it('refuses products of another condition', () => {
    expect(addTo(EMPTY_SELECTION, 'copd', 'h', all)).toBe(EMPTY_SELECTION)
  })

  it('accepts pulmonary rehab products under COPD', () => {
    expect(selectionFor(pick('d'), 'copd')).toEqual(['d'])
  })

  it('keeps a separate selection per condition', () => {
    const s = addTo(pick('a', 'b'), 'cardiac_rehab', 'h', all)
    expect(selectionFor(s, 'copd')).toEqual(['a', 'b'])
    expect(selectionFor(s, 'cardiac_rehab')).toEqual(['h'])
    expect(s.latest).toBe('cardiac_rehab')
  })

  it('clears only one condition', () => {
    const s = clearCondition(addTo(pick('a'), 'cardiac_rehab', 'h', all), 'cardiac_rehab')
    expect(selectionFor(s, 'copd')).toEqual(['a'])
    expect(selectionFor(s, 'cardiac_rehab')).toEqual([])
    expect(s.latest).toBe(null)
  })

  it('removes a product', () => {
    expect(selectionFor(removeFrom(pick('a', 'b'), 'copd', 'a'), 'copd')).toEqual(['b'])
  })

  it('replaces a condition from a shared link, cleaned', () => {
    const s = setCondition(pick('a'), 'copd', ['b', 'h', 'c', 'd', 'a'], all)
    expect(selectionFor(s, 'copd')).toEqual(['b', 'c', 'd'])
  })

  it('cleans stored data', () => {
    const s = sanitizeSelection(
      { byCondition: { copd: ['a', 'zzz', 'a', 'h', 'b'], cardiac_rehab: 'nope' }, latest: 'copd' },
      all,
    )
    expect(s).toEqual({ byCondition: { copd: ['a', 'b'] }, latest: 'copd' })
    expect(sanitizeSelection('junk', all)).toEqual(EMPTY_SELECTION)
  })
})
