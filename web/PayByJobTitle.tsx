import { useSearchParams } from 'react-router'
import { insightLimits } from '../shared/insight-limits.ts'
import { countries } from '../shared/lists.ts'
import type { JobTitlePay } from '../server/insight-service.ts'
import { ChoiceField } from './FormField.tsx'
import { NotLoaded } from './Messages.tsx'
import { PayRow, PayTable } from './PayTable.tsx'
import { useApi } from './use-api.ts'

/** The chosen country is in the address, so the back button and a shared link show the same figures. */
export function PayByJobTitle() {
  const [searchParams, setSearchParams] = useSearchParams()
  const country = searchParams.get('country') ?? ''

  return (
    <section className="mt-8">
      <h2 id="by-job-title" className="text-lg font-semibold">
        Pay by job title
      </h2>
      <p className="mb-4 text-sm text-muted-foreground">
        A group of fewer than {insightLimits.smallestGroup} people is marked as small, because one person changes its
        figures a lot.
      </p>
      <div className="max-w-xs">
        <ChoiceField
          label="Country"
          name="country"
          choices={Object.keys(countries)}
          emptyChoice="Choose a country"
          value={country}
          onChange={(event) => setSearchParams(event.target.value ? { country: event.target.value } : {})}
        />
      </div>
      {country && <JobTitles country={country} />}
    </section>
  )
}

function JobTitles({ country }: { country: string }) {
  const address = `/api/insights/job-titles?${new URLSearchParams({ country })}`
  const { data: jobTitles, message, isLoading } = useApi<JobTitlePay[]>(address)
  if (!jobTitles) return <NotLoaded message={message} />

  return (
    // While another country loads, the old figures stay, but fade.
    <div aria-busy={isLoading} className={`mt-4 ${isLoading ? 'opacity-50' : ''}`}>
      <PayTable labelledBy="by-job-title" groupedBy="Job title">
        {jobTitles.map((group) => (
          <PayRow key={group.jobTitle} name={group.jobTitle} pay={group} isSmallGroup={group.tooSmallToCompare} />
        ))}
      </PayTable>
    </div>
  )
}
