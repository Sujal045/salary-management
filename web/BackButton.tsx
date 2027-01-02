import { ArrowLeft } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router'
import { Button } from './components/ui/button.tsx'

/**
 * Goes back to the page HR came from. After a save, the employee's page takes the place of the form in the history
 * (replace: true), so Back never opens a form that was already saved.
 */
function BackButton() {
  const navigate = useNavigate()

  function goBack() {
    // React Router numbers the pages in the history from 0. On the first one, such as a shared link, there is none before it.
    const hasEarlierPage = window.history.state?.idx > 0
    return hasEarlierPage ? navigate(-1) : navigate('/employees')
  }

  return (
    <Button variant="ghost" size="sm" className="mb-3 -ml-2.5" onClick={goBack}>
      <ArrowLeft aria-hidden />
      Back
    </Button>
  )
}

/** Puts the button above every page that is not in the menu. */
export function PageWithBackButton() {
  return (
    <>
      <BackButton />
      <Outlet />
    </>
  )
}
