import { Navigate, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary'
import { NavBar } from './components/NavBar'
import { ApplicationResultProvider } from './context/ApplicationResultProvider'
import { ApplicationPage } from './pages/ApplicationPage'
import { ChangePinPage } from './pages/ChangePinPage'
import { ResultPage } from './pages/ResultPage'

export default function App() {
  return (
    <ErrorBoundary>
      <ApplicationResultProvider>
        <NavBar />
        <main className="page-width">
          <Routes>
            <Route path="/" element={<ApplicationPage />} />
            <Route path="/result" element={<ResultPage />} />
            <Route path="/change-pin" element={<ChangePinPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="page-width site-footer">Demo project. No real cards are issued.</footer>
      </ApplicationResultProvider>
    </ErrorBoundary>
  )
}
