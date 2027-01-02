import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { formatMoney } from '../shared/money.ts'
import type { EmployeeDetails } from '../server/employee-service.ts'
import { Badge } from './components/ui/badge.tsx'
import { Button } from './components/ui/button.tsx'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table.tsx'
import { formatDate } from './format-date.ts'
import { ErrorMessage, NotLoaded } from './Messages.tsx'
import { useApi } from './use-api.ts'
import { useForm } from './use-form.ts'

export function EmployeePage() {
  const { id } = useParams()
  const notice: string | undefined = useLocation().state?.notice // what another page has just saved
  const { data: employee, message, reload } = useApi<EmployeeDetails>(`/api/employees/${id}`)
  if (!employee) return <NotLoaded message={message} />

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold">{employee.name}</h1>
        {employee.hasLeft && <Badge variant="secondary">Left</Badge>}
        <div className="ml-auto flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to={`/employees/${id}/edit`}>Edit details</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={`/employees/${id}/leaving`}>{employee.leavingDate ? 'Change last day' : 'Record last day'}</Link>
          </Button>
          {employee.hasLeft && (
            <Button asChild variant="outline">
              <Link to={`/employees/${id}/return`}>Record return</Link>
            </Button>
          )}
          <Button asChild>
            <Link to={`/employees/${id}/salary`}>Change salary</Link>
          </Button>
        </div>
      </div>
      {notice && (
        <p role="status" className="my-4 rounded-lg border bg-muted px-4 py-3">
          {notice}
        </p>
      )}
      <Details employee={employee} />
      <h2 className="mt-8 mb-2 text-lg font-semibold">Salary history</h2>
      <p className="text-sm text-muted-foreground">Yearly, before tax, for full-time hours.</p>
      <SalaryHistory employee={employee} onCancelled={reload} />
    </>
  )
}

function Details({ employee }: { employee: EmployeeDetails }) {
  const details = {
    Email: employee.email,
    Country: employee.country,
    Department: employee.department,
    'Job title': employee.jobTitle,
    Joined: formatDate(employee.joinedOn),
    ...(employee.leavingDate && { 'Last day': formatDate(employee.leavingDate) }),
  }

  return (
    <dl className="mt-4 grid gap-4 sm:grid-cols-3">
      {Object.entries(details).map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

type Salary = EmployeeDetails['salaries'][number]

const statusNames = {
  planned: 'Planned',
  current: 'Current',
  past: 'Past',
  corrected: 'Corrected',
  cancelled: 'Cancelled',
}

type HistoryProps = { employee: EmployeeDetails; onCancelled: () => void }

function SalaryHistory({ employee, onCancelled }: HistoryProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>From</TableHead>
          <TableHead className="text-right">Salary</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Reason</TableHead>
          <TableHead>
            <span className="sr-only">Cancel</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {employee.salaries.map((salary) => {
          const { id, effectiveDate, amount, currency, status, reason } = salary
          const statusName = status === 'current' && employee.hasLeft ? 'Last' : statusNames[status]
          const neverCounts = status === 'corrected' || status === 'cancelled'
          return (
            <TableRow key={id} className={neverCounts ? 'text-muted-foreground' : ''}>
              <TableCell>{formatDate(effectiveDate)}</TableCell>
              <TableCell className={`text-right tabular-nums ${neverCounts ? 'line-through' : ''}`}>
                {formatMoney(amount, currency)}
              </TableCell>
              <TableCell>
                <Badge variant={status === 'current' ? 'default' : 'outline'}>{statusName}</Badge>
              </TableCell>
              <TableCell className="whitespace-normal">{reason}</TableCell>
              <TableCell className="text-right">
                {salary.canCancel && <CancelRaise salary={salary} onCancelled={onCancelled} />}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function CancelRaise({ salary, onCancelled }: { salary: Salary; onCancelled: () => void }) {
  const navigate = useNavigate()
  const page = `/employees/${salary.employeeId}`
  const from = `from ${formatDate(salary.effectiveDate)}`
  const { formProps, problemOf, message, isSaving } = useForm('POST', `/api${page}/salaries/${salary.id}/cancel`, () => {
    onCancelled()
    // Stays on this page, and replaces what the notice said before.
    return navigate(page, { replace: true, state: { notice: `The raise ${from} is cancelled.` } })
  })

  return (
    <form {...formProps}>
      {message && <ErrorMessage message={problemOf('salary') ?? message} />}
      <Button type="submit" variant="outline" size="sm" disabled={isSaving} aria-label={`Cancel raise ${from}`}>
        Cancel raise
      </Button>
    </form>
  )
}
