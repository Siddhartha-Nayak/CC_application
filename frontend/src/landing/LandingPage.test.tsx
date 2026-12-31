import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'

// jsdom has no layout, so it does not provide these.
const scrollTo = vi.fn()

beforeEach(() => {
  vi.stubGlobal('scrollTo', scrollTo)
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function openPage() {
  render(
    <MemoryRouter initialEntries={['/welcome']}>
      <App />
    </MemoryRouter>,
  )
  await screen.findByRole('heading', { level: 1 }, { timeout: 5000 })
}

test('shows its headline, steps and features', async () => {
  await openPage()
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
    'Apply for a credit card and get your answer in one sitting',
  )
  expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(9)
})

test('numbers can be read before they are animated', async () => {
  await openPage()
  const numbers = screen.getByRole('region', { name: 'The application in numbers' })
  expect(within(numbers).getByText('₹4,00,000')).toBeInTheDocument()
})

test('the moving list can be paused, and is announced once', async () => {
  await openPage()
  expect(screen.getAllByRole('list', { name: 'Technologies' })).toHaveLength(1)
  await userEvent.click(screen.getByRole('button', { name: 'Pause the list' }))
  expect(screen.getByRole('button', { name: 'Move the list' })).toBeInTheDocument()
})

test('the Apply now buttons open the application form', async () => {
  await openPage()
  const links = screen.getAllByRole('link', { name: 'Apply now' })
  for (const link of links) expect(link).toHaveAttribute('href', '/')
  await userEvent.click(links[0])
  expect(await screen.findByText('Step 1 of 3')).toBeInTheDocument()
  expect(scrollTo).toHaveBeenLastCalledWith(0, 0)
})
