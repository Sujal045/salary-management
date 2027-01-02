import { ratesFrom } from '../shared/rates.ts'
import type { CountryPay } from '../server/insight-service.ts'
import { formatDate } from './format-date.ts'
import { NotLoaded } from './Messages.tsx'
import { PaidFarFromMedian } from './PaidFarFromMedian.tsx'
import { PayByJobTitle } from './PayByJobTitle.tsx'
import { PayRow, PayTable } from './PayTable.tsx'
import { useApi } from './use-api.ts'

export function InsightsPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold">Insights</h1>
      <p className="mt-2 text-muted-foreground">
        Current salaries of everyone who works here today. Yearly, before tax, for full-time hours.
      </p>
      <PayByCountry />
      <PayByJobTitle />
      <PaidFarFromMedian />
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
      {countries ? (
        <PayTable labelledBy="by-country" groupedBy="Country">
          {countries.map((group) => (
            <PayRow key={group.country} name={group.country} pay={group} inDollars={group.inDollars} />
          ))}
        </PayTable>
      ) : (
        <NotLoaded message={message} />
      )}
    </section>
  )
}
