import { formatMoney } from '../shared/money.ts'
import { ratesFrom } from '../shared/rates.ts'
import type { CountryPay } from '../server/insight-service.ts'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table.tsx'
import { formatDate } from './format-date.ts'
import { NotLoaded } from './Messages.tsx'
import { useApi } from './use-api.ts'

export function InsightsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Insights</h1>
      <p className="mt-2 text-muted-foreground">
        Current salaries of everyone who works here today. Yearly, before tax, for full-time hours.
      </p>
      <PayByCountry />
    </>
  )
}

function PayByCountry() {
  const { data: countries, message } = useApi<CountryPay[]>('/api/insights/countries')

  return (
    <section className="mt-8">
      <h2 id="by-country" className="text-lg font-semibold">
        Pay by country
      </h2>
      <p className="text-sm text-muted-foreground">
        US dollars are only for comparing countries. They use the European Central Bank’s exchange rates of{' '}
        {formatDate(ratesFrom)}.
      </p>
      {countries ? <CountryTable countries={countries} /> : <NotLoaded message={message} />}
    </section>
  )
}

function CountryTable({ countries }: { countries: CountryPay[] }) {
  return (
    <Table aria-labelledby="by-country">
      <TableHeader>
        <TableRow>
          <TableHead>Country</TableHead>
          <TableHead className="text-right">People</TableHead>
          <TableHead className="text-right">Median</TableHead>
          <TableHead className="text-right">Average</TableHead>
          <TableHead className="text-right">Yearly total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {countries.map(({ country, currency, people, median, average, total, inDollars }) => (
          <TableRow key={country}>
            <TableCell>{country}</TableCell>
            <TableCell className="text-right tabular-nums">{people.toLocaleString('en')}</TableCell>
            <MoneyCell amount={median} currency={currency} dollars={inDollars.median} />
            <MoneyCell amount={average} currency={currency} dollars={inDollars.average} />
            <MoneyCell amount={total} currency={currency} dollars={inDollars.total} />
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/** An amount, with the same amount in US dollars on a second line. */
function MoneyCell({ amount, currency, dollars }: { amount: number; currency: string; dollars: number }) {
  return (
    <TableCell className="text-right tabular-nums">
      {formatMoney(amount, currency)}{' '}
      <span className="block text-muted-foreground">{formatMoney(dollars, 'USD')}</span>
    </TableCell>
  )
}
