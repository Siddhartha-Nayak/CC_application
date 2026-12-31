import { createContext, useContext } from 'react'
import type { ApplicationResponse } from '../api/types'

export interface ApplicationResultState {
  result: ApplicationResponse | null
  setResult: (result: ApplicationResponse | null) => void
}

export const ApplicationResultContext = createContext<ApplicationResultState | null>(null)

export function useApplicationResult(): ApplicationResultState {
  const state = useContext(ApplicationResultContext)
  if (!state) throw new Error('useApplicationResult needs an ApplicationResultProvider')
  return state
}
