import { calculateScore, changePin, decide, submitApplication } from './mock'
import type { ApplicationRequest } from './types'

const request: ApplicationRequest = {
  fullName: 'Test Customer',
  dateOfBirth: '1990-01-01',
  email: 'test@example.com',
  phone: '+10000000000',
  employmentType: 'SALARIED',
  employerName: 'Example Ltd',
  annualSalaryUsd: 60_000,
  existingCardCount: 0,
  documentType: 'PASSPORT',
  documentNumber: 'A1234567',
}

const pinChange = {
  cardNumber: '4000000000000002',
  firstTimePin: '0000',
  documentNumber: 'A1234567',
  newPin: '1234',
  confirmPin: '1234',
}

function passesLuhn(cardNumber: string) {
  const sum = [...cardNumber].reverse().reduce((total, char, index) => {
    const value = Number(char) * (index % 2 === 1 ? 2 : 1)
    return total + (value > 9 ? value - 9 : value)
  }, 0)
  return sum % 10 === 0
}

test.each([
  [0, 2, 300],
  [250_000, 2, 300],
  [250_000, 1, 500],
  [200_000.01, 0, 500],
  [200_000, 0, 150],
  [50_000, 0, 150],
  [49_999.99, 0, 50],
  [0, 0, 50],
])('salary %d with %d cards scores %d', (annualSalaryUsd, existingCardCount, score) => {
  expect(calculateScore({ annualSalaryUsd, existingCardCount })).toBe(score)
})

test.each([
  [501, 'APPROVED', 'PLATINUM', 40_000],
  [500, 'APPROVED', 'PLATINUM', 40_000],
  [499, 'APPROVED', 'GOLD', 20_000],
  [300, 'APPROVED', 'GOLD', 20_000],
  [299, 'APPROVED', 'VISA', 10_000],
  [150, 'APPROVED', 'VISA', 10_000],
  [149, 'DOCUMENTS_REQUIRED', null, null],
  [50, 'DOCUMENTS_REQUIRED', null, null],
  [49, 'REJECTED', null, null],
])('score %d gives %s, card %s, limit %s', (score, status, cardType, creditLimitUsd) => {
  expect(decide(score)).toEqual({ status, cardType, creditLimitUsd })
})

test('an approved application gets a valid card number and the mock PIN', async () => {
  const response = await submitApplication(request)
  expect(response).toMatchObject({ status: 'APPROVED', score: 150, firstTimePin: '0000' })
  expect(response.cardNumber).toMatch(/^\d{16}$/)
  expect(passesLuhn(response.cardNumber!)).toBe(true)
})

test('an application that is not approved gets no card details', async () => {
  const response = await submitApplication({ ...request, annualSalaryUsd: 10_000 })
  expect(response).toMatchObject({
    status: 'DOCUMENTS_REQUIRED',
    cardType: null,
    creditLimitUsd: null,
    cardNumber: null,
    firstTimePin: null,
  })
})

test('PIN change accepts only the mock first-time PIN', async () => {
  await expect(changePin(pinChange)).resolves.toBeUndefined()
  await expect(changePin({ ...pinChange, firstTimePin: '1111' })).rejects.toMatchObject({
    status: 422,
    code: 'CARD_DETAILS_MISMATCH',
  })
})
