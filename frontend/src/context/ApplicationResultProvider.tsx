import { useMemo, useState, type ReactNode } from 'react'
import { ApplicationResultContext, type ApplicationResultState } from './applicationResult'

type Stored = Pick<ApplicationResultState, 'result' | 'cardholderName'>

// Memory only: the result holds a card number and PIN, so it must not be stored in the browser.
export function ApplicationResultProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<Stored>({ result: null })
  const state = useMemo<ApplicationResultState>(
    () => ({
      ...stored,
      setResult: (result, cardholderName) => setStored({ result, cardholderName }),
    }),
    [stored],
  )
  return <ApplicationResultContext value={state}>{children}</ApplicationResultContext>
}
