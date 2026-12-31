import { lazy, Suspense } from 'react'
import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { NavBar } from './components/NavBar'
import { ApplicationResultProvider } from './context/ApplicationResultProvider'
import { ApplicationPage } from './pages/ApplicationPage'
import { ChangePinPage } from './pages/ChangePinPage'
import { ResultPage } from './pages/ResultPage'

// Loaded only when it is opened, so its animation code does not slow down the application form.
const LandingPage = lazy(async () => ({
  default: (await import('./landing/LandingPage')).LandingPage,
}))

export default function App() {
  return (
    <ErrorBoundary>
      <ApplicationResultProvider>
        <NavBar />
        <Routes>
          <Route
            path="/welcome"
            element={
              <main>
                <Suspense>
                  <LandingPage />
                </Suspense>
              </main>
            }
          />
          <Route
            element={
              <main className="page-width">
                <Outlet />
              </main>
            }
          >
            <Route path="/" element={<ApplicationPage />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/change-pin" element={<ChangePinPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
        <footer className="page-width site-footer">Demo project. No real cards are issued.</footer>
      </ApplicationResultProvider>
    </ErrorBoundary>
  )
}
