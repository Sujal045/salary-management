import { Link } from 'react-router'
import { insightLimits } from '../shared/insight-limits.ts'
import { formatMoney } from '../shared/money.ts'
import type { FarFromMedian } from '../server/insight-service.ts'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table.tsx'
import { NotLoaded } from './Messages.tsx'
import { useApi } from './use-api.ts'

export function PaidFarFromMedian() {
  const { data: people, message } = useApi<FarFromMedian[]>('/api/insights/far-from-median')

  return (
    <section className="mt-8">
      <h2 id="far-from-median" className="text-lg font-semibold">
        Paid far from the median
      </h2>
      <p className="text-sm text-muted-foreground">
        More than {insightLimits.percent}% above or below the median for the same job title and country, in groups of at
        least {insightLimits.smallestGroup} people. The furthest come first.
      </p>
      {people ? <People people={people} /> : <NotLoaded message={message} />}
    </section>
  )
}

function People({ people }: { people: FarFromMedian[] }) {
  return (
    <>
      <p className="my-4">
        {people.length} {people.length === 1 ? 'person' : 'people'}
      </p>
      <Table aria-labelledby="far-from-median">
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Country</TableHead>
            <TableHead>Job title</TableHead>
            <TableHead className="text-right">Salary</TableHead>
            <TableHead className="text-right">Median</TableHead>
            <TableHead className="text-right">Difference</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {people.map(({ id, name, country, jobTitle, amount, median, currency, percentFromMedian }) => (
            <TableRow key={id}>
              <TableCell>
                <Link className="font-medium underline underline-offset-4" to={`/employees/${id}`}>
                  {name}
                </Link>
              </TableCell>
              <TableCell>{country}</TableCell>
              <TableCell>{jobTitle}</TableCell>
              <TableCell className="text-right tabular-nums">{formatMoney(amount, currency)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatMoney(median, currency)}</TableCell>
              <TableCell className="text-right tabular-nums">
                {Math.abs(percentFromMedian)}% {percentFromMedian > 0 ? 'above' : 'below'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </>
  )
}
