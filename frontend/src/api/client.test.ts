import axios, { AxiosError, type AxiosResponse } from 'axios'
import { changePin, submitApplication } from './client'
import type { ApplicationRequest } from './types'

const request = {
  cardNumber: '4000000000000002',
  firstTimePin: '0000',
  documentNumber: 'A1234567',
  newPin: '1234',
  confirmPin: '1234',
}

function failWith(response?: Partial<AxiosResponse>) {
  vi.spyOn(axios, 'post').mockRejectedValue(
    new AxiosError('failed', undefined, undefined, undefined, response as AxiosResponse),
  )
}

afterEach(() => vi.restoreAllMocks())

test('sends an application to the server and returns its decision', async () => {
  const application: ApplicationRequest = {
    fullName: 'Priya Nair',
    dateOfBirth: '1995-05-20',
    email: 'priya@example.com',
    phone: '+919876500000',
    employmentType: 'SALARIED',
    employerName: 'Example Ltd',
    annualSalaryUsd: 60_000,
    existingCardCount: 0,
    documentType: 'PASSPORT',
    documentNumber: 'A1234567',
  }
  const decision = { status: 'APPROVED', score: 150 }
  const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: decision })
  await expect(submitApplication(application)).resolves.toEqual(decision)
  expect(post).toHaveBeenCalledWith('/api/applications', application)
})

test('sends a PIN change to the server', async () => {
  const post = vi.spyOn(axios, 'post').mockResolvedValue({ data: '' })
  await expect(changePin(request)).resolves.toBeUndefined()
  expect(post).toHaveBeenCalledWith('/api/cards/pin', request)
})

test('passes on the error body sent by the server', async () => {
  const body = {
    status: 400,
    code: 'VALIDATION_FAILED',
    message: 'Check the form.',
    fieldErrors: [{ field: 'newPin', message: 'Must be 4 digits' }],
  }
  failWith({ status: 400, data: body })
  await expect(changePin(request)).rejects.toEqual(body)
})

test('reports a server that cannot be reached', async () => {
  failWith()
  await expect(changePin(request)).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
})

test('replaces a reply that is not an API error', async () => {
  failWith({ status: 502, data: '<html>Bad gateway</html>' })
  await expect(changePin(request)).rejects.toEqual({
    status: 502,
    code: 'INTERNAL_ERROR',
    message: 'Something went wrong. Please try again later.',
    fieldErrors: [],
  })
})
