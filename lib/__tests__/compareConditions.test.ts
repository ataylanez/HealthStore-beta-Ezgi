import { describe, it, expect } from 'vitest'
import type { App } from '@/lib/data'
import { groupByCondition, sanitizeIdsForCompare, sanitizeListIds } from '@/lib/compareConditions'

const app = (id: string, condition_tags: string[]): App => ({ id, app_name: id, condition_tags })

const luscii = app('luscii', ['copd'])
const mycopd = app('mycopd', ['copd', 'pulmonary_rehab'])
const myheart = app('myheart', ['cardiac_rehab'])
const wellinks = app('wellinks', ['copd'])
const all = [luscii, mycopd, myheart, wellinks]

describe('sanitizeListIds', () => {
  it('keeps products from any condition, in order', () => {
    expect(sanitizeListIds(['myheart', 'luscii', 'mycopd'], all)).toEqual(['myheart', 'luscii', 'mycopd'])
  })

  it('drops unknown ids and duplicates', () => {
    expect(sanitizeListIds(['luscii', 'nope', 'luscii', 'wellinks'], all)).toEqual(['luscii', 'wellinks'])
  })
})

describe('groupByCondition', () => {
  it('puts a multi-condition product under each of its conditions', () => {
    const groups = groupByCondition([luscii, mycopd, myheart])
    const byId = Object.fromEntries(groups.map((g) => [g.id, g.apps.map((a) => a.id)]))
    expect(byId).toEqual({
      copd: ['luscii', 'mycopd'],
      pulmonary_rehab: ['mycopd'],
      cardiac_rehab: ['myheart'],
    })
  })

  it('follows the order of conditions.json and uses its labels', () => {
    const groups = groupByCondition([myheart, mycopd])
    expect(groups.map((g) => g.id)).toEqual(['copd', 'pulmonary_rehab', 'cardiac_rehab'])
    expect(groups[0].label).not.toBe('copd')
  })

  it('leaves out conditions with no products', () => {
    expect(groupByCondition([])).toEqual([])
  })
})

describe('sanitizeIdsForCompare', () => {
  it('drops products that do not share the first product’s condition', () => {
    expect(sanitizeIdsForCompare(['luscii', 'myheart', 'mycopd'], all)).toEqual(['luscii', 'mycopd'])
  })
})
