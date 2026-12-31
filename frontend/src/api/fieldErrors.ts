import type { ApiError } from './types'

/** Separates errors that belong to a field on the form from messages to show above it. */
export function splitFieldErrors<Name extends string>(error: ApiError, formFields: Name[]) {
  const fields = formFields.flatMap((name) => {
    const match = error.fieldErrors.find((fieldError) => fieldError.field === name)
    return match ? [{ name, message: match.message }] : []
  })
  const others = error.fieldErrors.filter(({ field }) => !formFields.some((name) => name === field))
  return { fields, messages: [error.message, ...others.map(({ message }) => message)] }
}
