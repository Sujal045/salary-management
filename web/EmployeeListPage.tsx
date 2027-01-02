import { Link, useLocation, useSearchParams } from 'react-router'
import { formatMoney } from '../shared/money.ts'
import type { EmployeeList } from '../server/employee-service.ts'
import { Badge } from './components/ui/badge.tsx'
import { buttonVariants } from './components/ui/button.tsx'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './components/ui/table.tsx'
import { EmployeeSearch } from './EmployeeSearch.tsx'
import { NotLoaded } from './Messages.tsx'
import { useApi } from './use-api.ts'

const pageSize = 25

export function EmployeeListPage() {
  // The page and the API use the same names in the address, so it can be passed on as it is.
  const { data: list, message, isLoading } = useApi<EmployeeList>(`/api/employees${useLocation().search}`)

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Employees</h1>
        <Link className={buttonVariants()} to="/employees/new">
          Add employee
        </Link>
      </div>
      <EmployeeSearch />
      {list ? <Results list={list} isLoading={isLoading} /> : <NotLoaded message={message} />}
    </>
  )
}

function Results({ list, isLoading }: { list: EmployeeList; isLoading: boolean }) {
  if (list.total === 0) return <p>No employees match this search.</p>

  return (
    // While a new search loads, the old results stay, but fade.
    <div aria-busy={isLoading} className={isLoading ? 'opacity-50' : ''}>
      <p className="my-4">
        {list.total.toLocaleString('en')} {list.total === 1 ? 'employee' : 'employees'}
      </p>
      <EmployeeTable employees={list.employees} />
      <PageLinks total={list.total} />
    </div>
  )
}

function EmployeeTable({ employees }: Pick<EmployeeList, 'employees'>) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Country</TableHead>
          <TableHead>Department</TableHead>
          <TableHead>Job title</TableHead>
          <TableHead className="text-right">Current salary</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {employees.map((employee) => (
          <TableRow key={employee.id}>
            <TableCell>
              <Link className="font-medium underline underline-offset-4" to={`/employees/${employee.id}`}>
                {employee.name}
              </Link>
              {employee.hasLeft && <> <Badge variant="secondary">Left</Badge></>}
            </TableCell>
            <TableCell>{employee.country}</TableCell>
            <TableCell>{employee.department}</TableCell>
            <TableCell>{employee.jobTitle}</TableCell>
            <TableCell className="text-right tabular-nums">
              {employee.currentSalary
                ? formatMoney(employee.currentSalary.amount, employee.currentSalary.currency)
                : 'None yet'}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

function PageLinks({ total }: { total: number }) {
  const [searchParams] = useSearchParams()
  const page = Number(searchParams.get('page') ?? 1)
  const lastPage = Math.max(1, Math.ceil(total / pageSize))

  function linkTo(otherPage: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(otherPage))
    return `?${params}`
  }

  return (
    <nav aria-label="Pages" className="my-4 flex items-center gap-4">
      {page > 1 && (
        <Link className={buttonVariants({ variant: 'outline' })} to={linkTo(page - 1)}>
          Previous
        </Link>
      )}
      <span>
        Page {page} of {lastPage}
      </span>
      {page < lastPage && (
        <Link className={buttonVariants({ variant: 'outline' })} to={linkTo(page + 1)}>
          Next
        </Link>
      )}
    </nav>
  )
}
