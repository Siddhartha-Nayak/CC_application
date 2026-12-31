import { applicationSchema, isAdult } from './applicationSchema'

const valid = {
  fullName: 'Test Customer',
  dateOfBirth: '1990-01-01',
  email: 'test@example.com',
  phone: '+1234567890',
  employmentType: 'SALARIED',
  employerName: 'Example Ltd',
  annualSalaryUsd: '60000.50',
  existingCardCount: '0',
  documentType: 'PASSPORT',
  documentNumber: 'A1234567',
}

function errorFields(changes: Partial<typeof valid>) {
  const result = applicationSchema.safeParse({ ...valid, ...changes })
  return result.success ? [] : [...new Set(result.error.issues.map((issue) => issue.path[0]))]
}

test('turns valid text into the API request', () => {
  expect(applicationSchema.parse({ ...valid, documentNumber: ' a1234567 ' })).toEqual({
    ...valid,
    annualSalaryUsd: 60000.5,
    existingCardCount: 0,
  })
})

test.each([
  ['the first minute', new Date(2026, 11, 31, 0, 1)],
  ['the last minute', new Date(2026, 11, 31, 23, 59)],
])('counts 18 years by calendar date in %s of the day', (_, now) => {
  expect(isAdult('2008-12-31', now)).toBe(true)
  expect(isAdult('2009-01-01', now)).toBe(false)
  expect(isAdult('2009-12-31', now)).toBe(false)
})

test.each([
  ['PASSPORT', 'A1234567', true],
  ['PASSPORT', 'a1234567', true],
  ['PASSPORT', 'A123456', false],
  ['PASSPORT', 'A12345678', false],
  ['PASSPORT', '12345678', false],
  ['PASSPORT', 'ABCDE1234F', false],
  ['PAN', 'ABCDE1234F', true],
  ['PAN', ' abcde1234f ', true],
  ['PAN', 'ABCD1234F', false],
  ['PAN', 'ABCDE12345', false],
  ['PAN', 'A1234567', false],
])('%s %s is accepted: %s', (documentType, documentNumber, accepted) => {
  expect(errorFields({ documentType, documentNumber })).toEqual(accepted ? [] : ['documentNumber'])
})

test.each([
  ['fullName', ['Al', 'a'.repeat(100)], ['', '  ', 'A', 'a'.repeat(101)]],
  ['employerName', ['AB', 'a'.repeat(100)], ['', 'A', 'a'.repeat(101)]],
  ['dateOfBirth', ['1990-02-28'], ['', '1990-02-30', '01/01/1990']],
  ['email', ['a@example.com'], ['', 'a', 'a@', '@example.com']],
  ['phone', ['1234567890', '+123456789012345'], ['', '123456789', '1234567890123456', '12345-67890']],
  ['employmentType', ['SALARIED', 'SELF_EMPLOYED'], ['', 'OTHER']],
  ['documentType', ['PASSPORT'], ['', 'OTHER']],
  ['annualSalaryUsd', ['0', '10000000', '1.25'], ['', '-1', '10000000.01', '1.255', '1e5', '50,000']],
  ['existingCardCount', ['0', '20'], ['', '-1', '21', '1.5']],
])('%s follows its rule', (field, accepted, refused) => {
  for (const value of accepted) expect([value, errorFields({ [field]: value })]).toEqual([value, []])
  for (const value of refused) expect([value, errorFields({ [field]: value })]).toEqual([value, [field]])
})
