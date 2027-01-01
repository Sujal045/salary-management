import { expect, test } from 'vitest'
import { generateEmployees } from './generate.ts'

const sample = generateEmployees()

test('there are 10,000 employees, and they are the same every time', () => {
  expect(sample).toHaveLength(10_000)
  expect(generateEmployees()).toEqual(sample)
})
