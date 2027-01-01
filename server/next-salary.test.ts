import { expect, test } from 'vitest'
import { nextSalaryAfter } from './next-salary.ts'

const january = { effectiveDate: '2026-01-01', amount: 5_000_000 }
const june = { effectiveDate: '2026-06-01', amount: 6_000_000 }
const december = { effectiveDate: '2026-12-01', amount: 6_500_000 }

test('a change in April is told about the raise planned for June, the first one after it', () => {
  expect(nextSalaryAfter('2026-04-01', [december, january, june])).toBe(june)
})

test('a change in June replaces the June raise, so only December still applies', () => {
  expect(nextSalaryAfter('2026-06-01', [january, june, december])).toBe(december)
})

test('a change after every other salary has nothing to be told about', () => {
  expect(nextSalaryAfter('2027-01-01', [january, june, december])).toBeUndefined()
})
