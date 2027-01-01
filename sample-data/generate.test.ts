import { expect, test } from 'vitest'
import { countries, departments, jobTitles } from '../shared/lists.ts'
import { generateEmployees, sampleToday, type SampleEmployee } from './generate.ts'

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

/** The salaries in effect on the sample's "today", for everyone in one country with one job title. */
function currentPay(country: string, jobTitle: string) {
  return sample
    .filter(({ employee }) => employee.country === country && employee.jobTitle === jobTitle)
    .map(currentAmount)
}

function currentAmount({ salaries }: SampleEmployee) {
  return salaries.findLast((salary) => salary.effectiveDate <= sampleToday)!.amount
}

function median(amounts: number[]) {
  return amounts.toSorted((a, b) => a - b)[Math.floor(amounts.length / 2)]
}

test('pay depends on the country and the job title', () => {
  // In cents and paise: between 80,000 and 160,000 dollars, and between 1 and 3 million rupees.
  expect(median(currentPay('United States', 'Software Engineer'))).toBeGreaterThan(8_000_000)
  expect(median(currentPay('United States', 'Software Engineer'))).toBeLessThan(16_000_000)
  expect(median(currentPay('India', 'Software Engineer'))).toBeGreaterThan(100_000_000)
  expect(median(currentPay('India', 'Software Engineer'))).toBeLessThan(300_000_000)

  for (const country of Object.keys(countries)) {
    const senior = median(currentPay(country, 'Senior Software Engineer'))
    expect(senior).toBeGreaterThan(median(currentPay(country, 'Software Engineer')))
  }
})

test('a few people are paid far from the median, and a few groups are too small to compare', () => {
  const groups = Object.keys(countries).flatMap((country) => jobTitles.map((title) => currentPay(country, title)))
  const farFromMedian = groups.flatMap((group) => {
    const middle = median(group)
    return group.length < 5 ? [] : group.filter((amount) => Math.abs(amount - middle) > 0.4 * middle)
  })

  expect(farFromMedian.length).toBeGreaterThan(20)
  expect(farFromMedian.length).toBeLessThan(500)
  expect(groups.some((group) => group.length > 0 && group.length < 5)).toBe(true)
})
