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

test('the sample covers a whole working life', () => {
  const people = (matches: (person: SampleEmployee) => boolean) => sample.filter(matches).length
  const dates = ({ salaries }: SampleEmployee) => salaries.map((salary) => salary.effectiveDate)
  const leavingDate = ({ employee }: SampleEmployee) => employee.leavingDate ?? '9999-12-31'

  const hadARaise = people((person) => new Set(dates(person).filter((date) => date <= sampleToday)).size > 1)
  const hasAPlannedRaise = people((person) => dates(person).some((date) => date > sampleToday))
  const hadAMistakeCorrected = people((person) => new Set(dates(person)).size < person.salaries.length)
  const hasLeft = people((person) => leavingDate(person) < sampleToday)
  const isLeavingSoon = people((person) => leavingDate(person) >= sampleToday && leavingDate(person) < '2028')

  expect(hadARaise).toBeGreaterThan(1000)
  expect(hasAPlannedRaise).toBeGreaterThan(100)
  expect(hadAMistakeCorrected).toBeGreaterThan(10)
  expect(hasLeft).toBeGreaterThan(100)
  expect(isLeavingSoon).toBeGreaterThan(10)
})

test('nobody leaves before they joined, or gets a raise after they left', () => {
  const impossible = sample.filter(({ employee, salaries }) => {
    const { joinedOn, leavingDate } = employee
    return leavingDate && (leavingDate < joinedOn || salaries.some((salary) => salary.effectiveDate > leavingDate))
  })

  expect(impossible).toEqual([])
})
