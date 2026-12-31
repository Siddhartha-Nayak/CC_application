import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { changePin } from '../api/client'
import type { ApiError, ApplicationResponse } from '../api/types'
import { ApplicationResultContext } from '../context/applicationResult'
import { ChangePinPage } from './ChangePinPage'

vi.mock('../api/client')
const send = vi.mocked(changePin)
const setResult = vi.fn()

const result: ApplicationResponse = {
  applicationId: '3f0c7f0e-8f0e-4a57-9a53-0f4f5d1c2b3a',
  status: 'APPROVED',
  score: 500,
  cardType: 'PLATINUM',
  creditLimitInr: 400_000,
  cardNumber: '4000123456789017',
  firstTimePin: '0482',
}

const valid = {
  'Card number': '4000 1234 5678 9017',
  'Document number': ' a1234567 ',
  'First-time PIN': '0482',
  'New PIN': '1357',
  'Confirm new PIN': '1357',
}
const LABELS = Object.keys(valid) as (keyof typeof valid)[]
const PIN_LABELS = ['First-time PIN', 'New PIN', 'Confirm new PIN'] as const

function renderPage(memory: ApplicationResponse | null = null) {
  render(
    <ApplicationResultContext value={{ result: memory, setResult }}>
      <ChangePinPage />
    </ApplicationResultContext>,
  )
  return userEvent.setup()
}

type User = ReturnType<typeof userEvent.setup>

async function fill(user: User, changes: Partial<typeof valid> = {}) {
  for (const label of LABELS) {
    await user.clear(screen.getByLabelText(label))
    await user.type(screen.getByLabelText(label), { ...valid, ...changes }[label])
  }
}

const press = (user: User) => user.click(screen.getByRole('button', { name: 'Change PIN' }))

function failWith(changes: Partial<ApiError>) {
  send.mockRejectedValueOnce({ status: 400, code: 'X', message: 'Failed.', fieldErrors: [], ...changes })
}

beforeEach(() => {
  send.mockReset()
  setResult.mockReset()
})

test('an empty form shows an error on every field and sends nothing', async () => {
  const user = renderPage()
  await press(user)
  await waitFor(() => expect(screen.getByLabelText('Card number')).toHaveFocus())
  for (const label of LABELS) expect(screen.getByLabelText(label)).toBeInvalid()
  expect(screen.getByLabelText('Card number')).toHaveAccessibleDescription('Enter your card number')
  expect(send).not.toHaveBeenCalled()
})

test('PIN boxes hide what is typed and take at most 4 digits', async () => {
  const user = renderPage()
  for (const label of PIN_LABELS) {
    const input = screen.getByLabelText(label)
    expect(input).toHaveAttribute('type', 'password')
    expect(input).toHaveAttribute('inputmode', 'numeric')
    expect(input).toHaveAttribute('autocomplete', 'off')
    await user.type(input, '12345')
    expect(input).toHaveValue('1234')
  }
})

test.each<[keyof typeof valid, string, string]>([
  ['Card number', '4000 1234 5678 901', 'Enter the 16 digits of your card number'],
  ['Card number', '4000-1234-5678-9017', 'Enter the 16 digits of your card number'],
  ['Document number', '12345', 'Enter a valid passport or PAN number'],
  ['First-time PIN', '12', 'Enter 4 digits'],
  ['New PIN', '12a4', 'Enter 4 digits'],
  ['New PIN', '0482', 'Choose a PIN that is different from your first-time PIN'],
  ['Confirm new PIN', '1358', 'The two new PINs do not match'],
])('refuses %s "%s"', async (label, value, message) => {
  const user = renderPage()
  await fill(user, { [label]: value })
  await press(user)
  expect(await screen.findByText(message)).toBeInTheDocument()
  expect(screen.getByLabelText(label)).toHaveAccessibleDescription(new RegExp(message))
  expect(send).not.toHaveBeenCalled()
})

test('correcting the new PIN settles the error on its confirmation', async () => {
  const user = renderPage()
  await fill(user, { 'New PIN': '1358' })
  await press(user)
  await waitFor(() => expect(screen.getByLabelText('Confirm new PIN')).toBeInvalid())
  await user.clear(screen.getByLabelText('New PIN'))
  await user.type(screen.getByLabelText('New PIN'), '1357')
  await waitFor(() => expect(screen.getByLabelText('Confirm new PIN')).toBeValid())
})

test('fills in only the card number from the application result', () => {
  renderPage(result)
  expect(screen.getByLabelText('Card number')).toHaveValue(result.cardNumber)
  for (const label of LABELS.slice(1)) expect(screen.getByLabelText(label)).toHaveValue('')
})

test.each([
  ['a1234567', 'A1234567'],
  ['abcde1234f', 'ABCDE1234F'],
])('sends the tidied details for document %s, then clears everything', async (typed, sent) => {
  send.mockResolvedValueOnce(undefined)
  const user = renderPage(result)
  await fill(user, { 'Document number': ` ${typed} ` })
  await press(user)

  expect(await screen.findByRole('status')).toHaveTextContent('Your PIN is changed')
  expect(send).toHaveBeenCalledWith({
    cardNumber: '4000123456789017',
    documentNumber: sent,
    firstTimePin: '0482',
    newPin: '1357',
    confirmPin: '1357',
  })
  expect(setResult).toHaveBeenCalledWith(null)
  for (const label of LABELS) expect(screen.getByLabelText(label)).toHaveValue('')
})

test('a 422 shows the server message, clears only the PINs and allows another try', async () => {
  failWith({ status: 422, code: 'CARD_DETAILS_MISMATCH', message: 'The details do not match.' })
  const user = renderPage(result)
  await fill(user)
  await press(user)
  expect(await screen.findByRole('alert')).toHaveTextContent('The details do not match.')
  for (const label of PIN_LABELS) expect(screen.getByLabelText(label)).toHaveValue('')
  expect(screen.getByLabelText('Card number')).toHaveValue(valid['Card number'])
  expect(screen.getByLabelText('Document number')).toHaveValue(valid['Document number'])
  expect(screen.getByRole('button', { name: 'Change PIN' })).toBeEnabled()
  expect(setResult).not.toHaveBeenCalled()
})

test('a 423 shows the server message and disables the form', async () => {
  failWith({ status: 423, code: 'CARD_LOCKED', message: 'PIN change is locked.' })
  const user = renderPage()
  await fill(user)
  await press(user)
  expect(await screen.findByRole('alert')).toHaveTextContent('PIN change is locked.')
  for (const label of LABELS) expect(screen.getByLabelText(label)).toBeDisabled()
  for (const label of PIN_LABELS) expect(screen.getByLabelText(label)).toHaveValue('')
  expect(screen.getByRole('button', { name: 'Change PIN' })).toBeDisabled()
})

test('a server field error appears beside its field', async () => {
  failWith({ fieldErrors: [{ field: 'newPin', message: 'This PIN is too easy to guess' }] })
  const user = renderPage()
  await fill(user)
  await press(user)
  const newPin = screen.getByLabelText('New PIN')
  await waitFor(() => expect(newPin).toHaveAccessibleDescription(/This PIN is too easy to guess/))
  expect(newPin).toHaveFocus()
  expect(screen.getByLabelText('Confirm new PIN')).toBeValid()
})

test('a double click sends one request', async () => {
  let finish: () => void = () => {}
  send.mockReturnValue(new Promise((resolve) => (finish = resolve)))
  const user = renderPage()
  await fill(user)
  await user.dblClick(screen.getByRole('button', { name: 'Change PIN' }))
  expect(await screen.findByRole('button', { name: 'Sending…' })).toBeDisabled()
  finish()
  expect(await screen.findByRole('status')).toBeInTheDocument()
  expect(send).toHaveBeenCalledTimes(1)
})
