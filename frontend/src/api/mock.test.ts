import { calculateScore, changePin, decide, submitApplication } from './mock'
import type { ApplicationRequest } from './types'

const request: ApplicationRequest = {
  fullName: 'Priya Nair',
  dateOfBirth: '1990-01-01',
  email: 'test@example.com',
  phone: '+919876500000',
  employmentType: 'SALARIED',
  employerName: 'Example Ltd',
  annualSalaryInr: 600_000,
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
  [2_500_000, 2, 300],
  [2_500_000, 1, 500],
  [2_000_000.01, 0, 500],
  [2_000_000, 0, 150],
  [500_000, 0, 150],
  [499_999.99, 0, 50],
  [0, 0, 50],
])('salary %d with %d cards scores %d', (annualSalaryInr, existingCardCount, score) => {
  expect(calculateScore({ annualSalaryInr, existingCardCount })).toBe(score)
})

test.each([
  [501, 'APPROVED', 'PLATINUM', 400_000],
  [500, 'APPROVED', 'PLATINUM', 400_000],
  [499, 'APPROVED', 'GOLD', 200_000],
  [300, 'APPROVED', 'GOLD', 200_000],
  [299, 'APPROVED', 'VISA', 100_000],
  [150, 'APPROVED', 'VISA', 100_000],
  [149, 'DOCUMENTS_REQUIRED', null, null],
  [50, 'DOCUMENTS_REQUIRED', null, null],
  [49, 'REJECTED', null, null],
])('score %d gives %s, card %s, limit %s', (score, status, cardType, creditLimitInr) => {
  expect(decide(score)).toEqual({ status, cardType, creditLimitInr })
})

test('an approved application gets a valid card number and the mock PIN', async () => {
  const response = await submitApplication(request)
  expect(response).toMatchObject({ status: 'APPROVED', score: 150, firstTimePin: '0000' })
  expect(response.cardNumber).toMatch(/^\d{16}$/)
  expect(passesLuhn(response.cardNumber!)).toBe(true)
})

test('an application that is not approved gets no card details', async () => {
  const response = await submitApplication({ ...request, annualSalaryInr: 100_000 })
  expect(response).toMatchObject({
    status: 'DOCUMENTS_REQUIRED',
    cardType: null,
    creditLimitInr: null,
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
