import { z } from 'zod'
import { isDocumentNumber } from '../application/applicationSchema'

function pin(name: string) {
  return z
    .string()
    .min(1, `Enter ${name}`)
    .regex(/^[0-9]{4}$/, 'Enter 4 digits')
}

const cardSchema = z.object({
  cardNumber: z
    .string()
    .transform((value) => value.replace(/\s/g, ''))
    .pipe(
      z
        .string()
        .min(1, 'Enter your card number')
        .regex(/^[0-9]{16}$/, 'Enter the 16 digits of your card number'),
    ),
  documentNumber: z
    .string()
    .trim()
    .toUpperCase()
    .min(1, 'Enter your document number')
    .refine(isDocumentNumber, 'Enter a valid passport or PAN number'),
})

const pinsSchema = z
  .object({
    firstTimePin: pin('your first-time PIN'),
    newPin: pin('a new PIN'),
    confirmPin: pin('the new PIN again'),
  })
  .superRefine(({ firstTimePin, newPin, confirmPin }, context) => {
    if (newPin === firstTimePin) {
      context.addIssue({
        code: 'custom',
        path: ['newPin'],
        message: 'Choose a PIN that is different from your first-time PIN',
      })
    }
    if (confirmPin !== newPin) {
      context.addIssue({
        code: 'custom',
        path: ['confirmPin'],
        message: 'The two new PINs do not match',
      })
    }
  })

// Two parts, so a mistake in the card details does not hide a PIN that does not match.
export const pinChangeSchema = z.intersection(cardSchema, pinsSchema)

export type PinChangeFormValues = z.input<typeof pinChangeSchema>
export type PinChangeFieldName = keyof PinChangeFormValues

export const EMPTY_PIN_CHANGE: PinChangeFormValues = {
  cardNumber: '',
  firstTimePin: '',
  documentNumber: '',
  newPin: '',
  confirmPin: '',
}

/** In the order shown on the page. */
export const PIN_CHANGE_FIELDS: PinChangeFieldName[] = [
  'cardNumber',
  'documentNumber',
  'firstTimePin',
  'newPin',
  'confirmPin',
]
