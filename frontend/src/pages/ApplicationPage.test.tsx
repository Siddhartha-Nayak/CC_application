import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { submitApplication } from '../api/client'
import type { ApiError, ApplicationResponse } from '../api/types'
import { useApplicationResult } from '../context/applicationResult'
import { ApplicationResultProvider } from '../context/ApplicationResultProvider'
import { ApplicationPage } from './ApplicationPage'

vi.mock('../api/client')
const submit = vi.mocked(submitApplication)

const response: ApplicationResponse = {
  applicationId: '3f0c7f0e-8f0e-4a57-9a53-0f4f5d1c2b3a',
  status: 'APPROVED',
  score: 150,
  cardType: 'VISA',
  creditLimitUsd: 10_000,
  cardNumber: '4000000000000002',
  firstTimePin: '0000',
}

function StoredResult() {
  return <p>Stored: {useApplicationResult().result?.applicationId}</p>
}

function renderForm() {
  render(
    <MemoryRouter>
      <ApplicationResultProvider>
        <Routes>
          <Route path="/" element={<ApplicationPage />} />
          <Route path="/result" element={<StoredResult />} />
        </Routes>
      </ApplicationResultProvider>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

type User = ReturnType<typeof userEvent.setup>

const next = (user: User) => user.click(screen.getByRole('button', { name: 'Next' }))
const send = (user: User) => user.click(screen.getByRole('button', { name: 'Submit application' }))

async function fillPersonal(user: User, dateOfBirth = '1990-01-01') {
  await user.type(screen.getByLabelText('Full name'), 'Test Customer')
  await user.type(screen.getByLabelText('Date of birth'), dateOfBirth)
  await user.type(screen.getByLabelText('Email'), 'test@example.com')
  await user.type(screen.getByLabelText('Phone'), '1234567890')
  await next(user)
}

async function fillEmployment(user: User) {
  await user.selectOptions(await screen.findByLabelText('Employment type'), 'SALARIED')
  await user.type(screen.getByLabelText('Employer name'), 'Example Ltd')
  await user.type(screen.getByLabelText('Annual salary (USD)'), '60000')
  await user.type(screen.getByLabelText('Number of existing credit cards'), '0')
  await next(user)
}

async function fillDocument(user: User, documentNumber = 'a1234567') {
  await user.selectOptions(await screen.findByLabelText('Document type'), 'PASSPORT')
  await user.type(screen.getByLabelText('Document number'), documentNumber)
}

async function fillAll(user: User) {
  await fillPersonal(user)
  await fillEmployment(user)
  await fillDocument(user)
}

function apiError(changes: Partial<ApiError>): ApiError {
  return { status: 400, code: 'VALIDATION_FAILED', message: 'Check it.', fieldErrors: [], ...changes }
}

beforeEach(() => submit.mockReset())
afterEach(() => vi.useRealTimers())

test('an empty form shows errors beside its fields and sends nothing', async () => {
  const user = renderForm()
  await next(user)
  expect(await screen.findByText('Enter your full name')).toBeInTheDocument()
  expect(screen.getByLabelText('Full name')).toHaveAccessibleDescription('Enter your full name')
  expect(screen.getByLabelText('Full name')).toHaveFocus()
  expect(screen.getByText('Enter your date of birth')).toBeInTheDocument()
  expect(screen.getByText('Enter your email address')).toBeInTheDocument()
  expect(screen.getByText('Enter your phone number')).toBeInTheDocument()
  expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
  expect(submit).not.toHaveBeenCalled()
})

test('refuses age 17 and accepts someone who turns 18 today', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 31, 0, 30) })
  const user = renderForm()
  await fillPersonal(user, '2009-01-01')
  expect(await screen.findByText('You must be at least 18 years old')).toBeInTheDocument()

  const dateOfBirth = screen.getByLabelText('Date of birth')
  await user.clear(dateOfBirth)
  await user.type(dateOfBirth, '2008-12-31')
  await next(user)
  expect(await screen.findByText('Step 2 of 3')).toBeInTheDocument()
})

test('checks the document number again when the document type changes', async () => {
  const user = renderForm()
  await fillPersonal(user)
  await fillEmployment(user)
  await fillDocument(user, 'ABCDE1234F')
  await send(user)
  const number = screen.getByLabelText('Document number')
  await vi.waitFor(() => expect(number).toBeInvalid())
  expect(submit).not.toHaveBeenCalled()

  await user.selectOptions(screen.getByLabelText('Document type'), 'PAN')
  await vi.waitFor(() => expect(number).toBeValid())
})

test('going back keeps what was typed', async () => {
  const user = renderForm()
  await fillAll(user)
  await user.click(screen.getByRole('button', { name: 'Back' }))
  expect(screen.getByLabelText('Employment type')).toHaveValue('SALARIED')
  expect(screen.getByLabelText('Annual salary (USD)')).toHaveValue('60000')
  await user.click(screen.getByRole('button', { name: 'Back' }))
  expect(screen.getByLabelText('Full name')).toHaveValue('Test Customer')
  expect(screen.getByLabelText('Date of birth')).toHaveValue('1990-01-01')
  await next(user)
  await screen.findByText('Step 2 of 3')
  await next(user)
  expect(await screen.findByLabelText('Document number')).toHaveValue('a1234567')
})

test('a server field error opens its step, and can be corrected', async () => {
  submit.mockRejectedValueOnce(
    apiError({
      message: 'Please correct the highlighted fields.',
      fieldErrors: [
        { field: 'documentNumber', message: 'Unknown document' },
        { field: 'employerName', message: 'Employer not accepted' },
        { field: 'somethingElse', message: 'A rule without a field' },
      ],
    }),
  )
  const user = renderForm()
  await fillAll(user)
  await send(user)

  expect(await screen.findByText('Step 2 of 3')).toBeInTheDocument()
  const employer = screen.getByLabelText('Employer name')
  expect(employer).toHaveAccessibleDescription('Employer not accepted')
  expect(employer).toHaveFocus()
  expect(screen.getByRole('alert')).toHaveTextContent('Please correct the highlighted fields.')
  expect(screen.getByRole('alert')).toHaveTextContent('A rule without a field')

  await user.type(employer, ' Two')
  await vi.waitFor(() => expect(employer).toBeValid())
  await next(user)
  expect(await screen.findByLabelText('Document number')).toHaveAccessibleDescription(
    /Unknown document/,
  )
  submit.mockResolvedValueOnce(response)
  await send(user)
  expect(await screen.findByText(`Stored: ${response.applicationId}`)).toBeInTheDocument()
})

test('shows the server message for a duplicate application', async () => {
  const message = 'This document already has an approved application.'
  submit.mockRejectedValueOnce(apiError({ status: 409, code: 'DUPLICATE_APPLICATION', message }))
  const user = renderForm()
  await fillAll(user)
  await send(user)
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(screen.getByRole('alert')).toHaveFocus()
  expect(screen.getByText('Step 3 of 3')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Submit application' })).toBeEnabled()
})

test('a double click sends one valid request, then the result page has the reply', async () => {
  let reply: (value: ApplicationResponse) => void = () => {}
  submit.mockReturnValue(new Promise((resolve) => (reply = resolve)))
  const user = renderForm()
  await fillAll(user)
  await user.dblClick(screen.getByRole('button', { name: 'Submit application' }))
  expect(await screen.findByRole('button', { name: 'Sending…' })).toBeDisabled()

  reply(response)
  expect(await screen.findByText(`Stored: ${response.applicationId}`)).toBeInTheDocument()
  expect(submit).toHaveBeenCalledTimes(1)
  expect(submit).toHaveBeenCalledWith({
    fullName: 'Test Customer',
    dateOfBirth: '1990-01-01',
    email: 'test@example.com',
    phone: '1234567890',
    employmentType: 'SALARIED',
    employerName: 'Example Ltd',
    annualSalaryUsd: 60000,
    existingCardCount: 0,
    documentType: 'PASSPORT',
    documentNumber: 'A1234567',
  })
})
