type Salary = { effectiveDate: string }

/**
 * Finds the first salary that starts after the given date, so HR can be told that it still applies.
 * Pass only the salaries that count: no cancelled raises, and one for each date.
 */
export function nextSalaryAfter<T extends Salary>(date: string, salaries: T[]): T | undefined {
  const later = salaries.filter((salary) => salary.effectiveDate > date)
  return later.sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate))[0]
}
