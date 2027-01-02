import { Link, Navigate, NavLink, Route, Routes } from 'react-router'
import { PageWithBackButton } from './BackButton.tsx'
import { ChangeSalaryPage } from './ChangeSalaryPage.tsx'
import { EditEmployeePage } from './EditEmployeePage.tsx'
import { EmployeeListPage } from './EmployeeListPage.tsx'
import { EmployeePage } from './EmployeePage.tsx'
import { InsightsPage } from './InsightsPage.tsx'
import { LeavingPage } from './LeavingPage.tsx'
import { NewEmployeePage } from './NewEmployeePage.tsx'
import { ReturnPage } from './ReturnPage.tsx'

export function App() {
  return (
    <>
      <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-950">
        This is a demo with made-up data. Anyone can see and change it, so do not enter real names or salaries.
      </p>
      <header className="border-b py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-2 px-4">
          <Link className="font-semibold" to="/employees">
            Employee Salary Management
          </Link>
          <nav aria-label="Main" className="flex gap-4">
            <MenuLink to="/employees">Employees</MenuLink>
            <MenuLink to="/insights">Insights</MenuLink>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Routes>
          <Route path="/" element={<Navigate to="/employees" replace />} />
          <Route path="/employees" element={<EmployeeListPage />} />
          <Route element={<PageWithBackButton />}>
            <Route path="/employees/new" element={<NewEmployeePage />} />
            <Route path="/employees/:id" element={<EmployeePage />} />
            <Route path="/employees/:id/edit" element={<EditEmployeePage />} />
            <Route path="/employees/:id/salary" element={<ChangeSalaryPage />} />
            <Route path="/employees/:id/leaving" element={<LeavingPage />} />
            <Route path="/employees/:id/return" element={<ReturnPage />} />
          </Route>
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="*" element={<p>This page does not exist.</p>} />
        </Routes>
      </main>
    </>
  )
}

/** NavLink marks the current one, for a screen reader too. */
function MenuLink({ to, children }: { to: string; children: string }) {
  return (
    <NavLink className="text-muted-foreground aria-[current=page]:text-foreground aria-[current=page]:underline" to={to}>
      {children}
    </NavLink>
  )
}
