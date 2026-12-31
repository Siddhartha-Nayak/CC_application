import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

export class ErrorBoundary extends Component<Props, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <main className="page-width py-4">
        <div className="alert alert-danger" role="alert">
          <h1 className="h4">Something went wrong</h1>
          <p>This page could not be shown.</p>
          <a href="/">Back to the application form</a>
        </div>
      </main>
    )
  }
}
