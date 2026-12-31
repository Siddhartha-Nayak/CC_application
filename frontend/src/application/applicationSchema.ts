import { z } from 'zod'

const DOCUMENT_FORMATS = {
  PASSPORT: { pattern: /^[A-Z][0-9]{7}$/, help: '1 letter and 7 digits' },
  PAN: { pattern: /^[A-Z]{5}[0-9]{4}[A-Z]$/, help: '5 letters, 4 digits, 1 letter' },
}

/** For forms that do not ask for the document type. */
export function isDocumentNumber(value: string): boolean {
  return Object.values(DOCUMENT_FORMATS).some(({ pattern }) => pattern.test(value))
}

export function documentHelp(documentType: string): string | undefined {
  return documentType === 'PASSPORT' || documentType === 'PAN'
    ? DOCUMENT_FORMATS[documentType].help
    : undefined
}

// Compares calendar dates as YYYY-MM-DD text, so no time zone conversion can shift the day.
export function isAdult(dateOfBirth: string, today = new Date()): boolean {
  const year = String(today.getFullYear() - 18).padStart(4, '0')
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return dateOfBirth <= `${year}-${month}-${day}`
}

function requiredText(name: string) {
  return z.string().trim().min(1, `Enter your ${name}`)
}

function nameText(name: string) {
  return requiredText(name)
    .min(2, 'Enter at least 2 characters')
    .max(100, 'Enter at most 100 characters')
}

const customerSchema = z.object({
  fullName: nameText('full name'),
  dateOfBirth: requiredText('date of birth')
    .pipe(z.iso.date('Enter a valid date'))
    .refine((value) => isAdult(value), 'You must be at least 18 years old'),
  email: requiredText('email address').pipe(z.email('Enter a valid email address')),
  phone: requiredText('phone number').regex(
    /^\+?[0-9]{10,15}$/,
    'Enter 10 to 15 digits, with an optional + at the start',
  ),
  employmentType: z
    .string()
    .pipe(z.enum(['SALARIED', 'SELF_EMPLOYED'], 'Choose your employment type')),
  employerName: nameText('employer or business name'),
  // Kept as text until it is checked, so an empty field is an error and not 0.
  annualSalaryInr: requiredText('annual salary')
    .regex(/^[0-9]+(\.[0-9]{1,2})?$/, 'Enter an amount such as 500000 or 500000.50')
    .transform(Number)
    .refine((value) => value <= 10_000_000, 'Enter an amount up to 1,00,00,000'),
  existingCardCount: requiredText('number of existing cards')
    .regex(/^[0-9]+$/, 'Enter a whole number from 0 to 20')
    .transform(Number)
    .refine((value) => value <= 20, 'Enter a whole number from 0 to 20'),
})

const documentSchema = z
  .object({
    documentType: z.string().pipe(z.enum(['PASSPORT', 'PAN'], 'Choose a document type')),
    documentNumber: requiredText('document number').toUpperCase(),
  })
  .superRefine(({ documentType, documentNumber }, context) => {
    const format = DOCUMENT_FORMATS[documentType]
    if (!format.pattern.test(documentNumber)) {
      context.addIssue({
        code: 'custom',
        path: ['documentNumber'],
        message: `Enter ${format.help}`,
      })
    }
  })

export const applicationSchema = z.intersection(customerSchema, documentSchema)

export type ApplicationFormValues = z.input<typeof applicationSchema>
export type ApplicationFieldName = keyof ApplicationFormValues

export const EMPTY_APPLICATION: ApplicationFormValues = {
  fullName: '',
  dateOfBirth: '',
  email: '',
  phone: '',
  employmentType: '',
  employerName: '',
  annualSalaryInr: '',
  existingCardCount: '',
  documentType: '',
  documentNumber: '',
}

export const STEPS: { title: string; fields: ApplicationFieldName[] }[] = [
  { title: 'Personal details', fields: ['fullName', 'dateOfBirth', 'email', 'phone'] },
  {
    title: 'Employment',
    fields: ['employmentType', 'employerName', 'annualSalaryInr', 'existingCardCount'],
  },
  { title: 'Identity document', fields: ['documentType', 'documentNumber'] },
]
