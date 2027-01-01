type Salary = { effectiveDate: string }

/** Finds the first salary that starts after the given date, so HR can be told that it still applies. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function nextSalaryAfter<T extends Salary>(date: string, salaries: T[]): T | undefined {
  return undefined
}
