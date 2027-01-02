// Times the requests HR waits for most. It only reads. Run it with the address of a running app:
//   node measure/speed.ts http://localhost:3000
const address = process.argv[2] ?? 'http://localhost:3000'
const times = 20

const requests = {
  'First page of the list': '/api/employees',
  'Last page of the list': '/api/employees?page=400',
  'Search by part of a name': '/api/employees?search=an',
  'Search by country and job title': '/api/employees?country=India&jobTitle=Software%20Engineer',
  'One employee with their history': '/api/employees/5000',
  'Pay by country': '/api/insights/countries',
  'Pay by job title in India': '/api/insights/job-titles?country=India',
  'Paid far from the median': '/api/insights/far-from-median',
}

async function timeOf(path: string) {
  const start = performance.now()
  const response = await fetch(address + path)
  await response.text()
  if (!response.ok) throw new Error(`${path} answered ${response.status}`)
  return performance.now() - start
}

await timeOf('/api/health') // opens the connection, so that it is not part of the first time

const results: Record<string, { 'median ms': number; 'slowest ms': number }> = {}
for (const [name, path] of Object.entries(requests)) {
  const all: number[] = []
  for (let i = 0; i < times; i++) all.push(await timeOf(path))
  all.sort((a, b) => a - b)
  results[name] = { 'median ms': Math.round(all[times / 2]), 'slowest ms': Math.round(all.at(-1)!) }
}
console.table(results)
