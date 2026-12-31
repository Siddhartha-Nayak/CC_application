import type { ComponentProps } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'

interface Props extends Omit<ComponentProps<'input'>, 'name'> {
  label: string
  registration: UseFormRegisterReturn
  error?: string
  help?: string
  /** Shows a drop-down list instead of a text box. */
  options?: { value: string; label: string }[]
}

export function FormField({ label, registration, error, help, options, ...inputProps }: Props) {
  const id = registration.name
  const describedBy = [help && `${id}-help`, error && `${id}-error`].filter(Boolean).join(' ')
  const shared = {
    ...registration,
    id,
    'aria-invalid': Boolean(error),
    'aria-describedby': describedBy || undefined,
  }
  const invalidClass = error ? ' is-invalid' : ''
  return (
    <div className="mb-3">
      <label className="form-label" htmlFor={id}>
        {label}
      </label>
      {options ? (
        <select {...shared} className={`form-select${invalidClass}`}>
          <option value="">Choose…</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input type="text" {...inputProps} {...shared} className={`form-control${invalidClass}`} />
      )}
      {help && (
        <div id={`${id}-help`} className="form-text">
          {help}
        </div>
      )}
      {error && (
        <div id={`${id}-error`} className="invalid-feedback">
          {error}
        </div>
      )}
    </div>
  )
}
