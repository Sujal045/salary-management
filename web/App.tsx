import { Navigate, Route, Routes } from 'react-router'
import { EmployeeListPage } from './EmployeeListPage.tsx'

export function App() {
  return (
    <main>
      <h1>Employee Salary Management</h1>
      <p>This is a demo with made-up data. Anyone can see and change it, so do not enter real names or salaries.</p>
      <Routes>
        <Route path="/" element={<Navigate to="/employees" replace />} />
        <Route path="/employees" element={<EmployeeListPage />} />
      </Routes>
    </main>
  )
}
