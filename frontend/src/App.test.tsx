import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'

test.each([
  ['/', 'Apply for a credit card'],
  ['/result', 'Apply for a credit card'], // No result in memory: back to the form.
  ['/change-pin', 'Change your PIN'],
])('%s shows its page and the navigation bar', (path, heading) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
  expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
  expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
})
