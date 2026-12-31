import { useMemo, useState, type ReactNode } from 'react'
import type { ApplicationResponse } from '../api/types'
import { ApplicationResultContext } from './applicationResult'

// Memory only: the result holds a card number and PIN, so it must not be stored in the browser.
export function ApplicationResultProvider({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<ApplicationResponse | null>(null)
  const state = useMemo(() => ({ result, setResult }), [result])
  return <ApplicationResultContext value={state}>{children}</ApplicationResultContext>
}
