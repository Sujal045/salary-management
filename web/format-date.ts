/** Shows a date such as "2026-06-01" as "1 Jun 2026", which reads the same in every country. */
export function formatDate(date: string) {
  // The date has no time, so it is read and shown in UTC. Otherwise it could become the day before.
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(date))
}
