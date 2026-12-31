import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { ApplicationResponse, CardType } from '../api/types'
import { ApplicationResultContext } from '../context/applicationResult'
import { ResultPage } from './ResultPage'

const approved: ApplicationResponse = {
  applicationId: '3f0c7f0e-8f0e-4a57-9a53-0f4f5d1c2b3a',
  status: 'APPROVED',
  score: 742,
  cardType: 'PLATINUM',
  creditLimitInr: 400_000,
  cardNumber: '4000123456789017',
  firstTimePin: '0482',
}

const noCard = { cardType: null, creditLimitInr: null, cardNumber: null, firstTimePin: null }

function renderResult(result: ApplicationResponse | null) {
  render(
    <ApplicationResultContext value={{ result, setResult: () => {} }}>
      <MemoryRouter initialEntries={['/result']}>
        <Routes>
          <Route path="/" element={<p>Form page</p>} />
          <Route path="/result" element={<ResultPage />} />
          <Route path="/change-pin" element={<p>PIN page</p>} />
        </Routes>
      </MemoryRouter>
    </ApplicationResultContext>,
  )
}

test('an approved application shows the card, the PIN and the score', () => {
  renderResult(approved)
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Your application is approved')
  expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  const card = screen.getByRole('region', { name: 'Your new card' })
  expect(card).toHaveTextContent('Platinum')
  expect(card).toHaveTextContent('₹4,00,000')
  expect(screen.getByText('4000 1234 5678 9017')).toBeInTheDocument()
  expect(screen.getByText('0482')).toBeInTheDocument()
  expect(screen.getByText(/shown only once/)).toBeInTheDocument()
  expect(screen.getByText('Your credit score: 742')).toBeInTheDocument()
})

test.each<[CardType, string]>([
  ['PLATINUM', 'Platinum'],
  ['GOLD', 'Gold'],
  ['VISA', 'Visa'],
])('%s is named on the card and in the explanation', (cardType, name) => {
  renderResult({ ...approved, cardType })
  expect(screen.getByRole('region', { name: 'Your new card' })).toHaveTextContent(name)
  expect(screen.getByText(`This score qualifies for our ${name} card.`)).toBeInTheDocument()
})

test('the button opens the PIN change page', async () => {
  renderResult(approved)
  await userEvent.click(screen.getByRole('link', { name: 'Change your PIN' }))
  expect(screen.getByText('PIN page')).toBeInTheDocument()
})

test.each<[ApplicationResponse['status'], number, string]>([
  ['DOCUMENTS_REQUIRED', 75, 'We need more documents'],
  ['REJECTED', 12, 'We cannot offer you a card'],
])('%s shows its message and score without any card details', (status, score, title) => {
  renderResult({ ...approved, ...noCard, status, score })
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title)
  expect(screen.getByText(`Your credit score: ${score}`)).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Your new card' })).not.toBeInTheDocument()
  expect(screen.queryByText(/PIN/)).not.toBeInTheDocument()
  expect(screen.queryByRole('link', { name: 'Change your PIN' })).not.toBeInTheDocument()
})

test('without a result it goes back to the form', () => {
  renderResult(null)
  expect(screen.getByText('Form page')).toBeInTheDocument()
})
