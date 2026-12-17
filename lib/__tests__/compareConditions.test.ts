import { describe, it, expect } from 'vitest'
import type { App } from '@/lib/data'
import { appConditionTags, MAX_COMPARE, sanitizeIdsForCompare } from '@/lib/compareConditions'

const app = (id: string, condition_tags: string[]): App => ({ id, app_name: id, condition_tags })

const luscii = app('luscii', ['copd'])
const mycopd = app('mycopd', ['copd', 'pulmonary_rehab'])
const myheart = app('myheart', ['cardiac_rehab'])
const wellinks = app('wellinks', ['copd'])
const rehab = app('rehab', ['pulmonary_rehab'])
const all = [luscii, mycopd, myheart, wellinks, rehab]

describe('appConditionTags', () => {
  it('treats pulmonary rehab as COPD, without duplicates', () => {
    expect(appConditionTags(mycopd)).toEqual(['copd'])
    expect(appConditionTags(rehab)).toEqual(['copd'])
  })
})

describe('sanitizeIdsForCompare', () => {
  it('drops products that do not share the first product’s condition', () => {
    expect(sanitizeIdsForCompare(['luscii', 'myheart', 'mycopd'], all)).toEqual(['luscii', 'mycopd'])
  })

  it('keeps at most three products', () => {
    expect(MAX_COMPARE).toBe(3)
    expect(sanitizeIdsForCompare(['luscii', 'mycopd', 'wellinks', 'rehab'], all)).toEqual([
      'luscii',
      'mycopd',
      'wellinks',
    ])
  })

  it('compares a pulmonary rehab product with COPD products', () => {
    expect(sanitizeIdsForCompare(['rehab', 'luscii'], all)).toEqual(['rehab', 'luscii'])
  })

  it('drops unknown ids and duplicates', () => {
    expect(sanitizeIdsForCompare(['luscii', 'nope', 'luscii', 'wellinks'], all)).toEqual(['luscii', 'wellinks'])
  })
})
