import { expect, test } from 'vitest'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import { generateEmployees } from './generate.ts'

const sample = generateEmployees()

test('there are 10,000 employees, and they are the same every time', () => {
  expect(sample).toHaveLength(10_000)
  expect(generateEmployees()).toEqual(sample)
})

test('the sample data uses every country, department and job title in our lists, and no others', () => {
  const used = (field: 'country' | 'department' | 'jobTitle') => new Set(sample.map(({ employee }) => employee[field]))

  expect(used('country')).toEqual(new Set(Object.keys(countries)))
  expect(used('department')).toEqual(new Set(departments))
  expect(used('jobTitle')).toEqual(new Set(jobTitles))
})

test('every sample employee follows our rules', () => {
  expect(new Set(sample.map(({ employee }) => employee.email)).size).toBe(sample.length)

  const brokenSalaries = sample.flatMap(({ employee, salaries }) =>
    salaries.filter(
      (salary) =>
        salary.currency !== countries[employee.country] ||
        salary.effectiveDate < employee.joinedOn ||
        !Number.isInteger(salary.amount) ||
        salary.amount <= 0,
    ),
  )
  expect(brokenSalaries).toEqual([])
})
