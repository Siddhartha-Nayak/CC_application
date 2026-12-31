import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { submitApplication } from '../api/client'
import type { ApiError, ApplicationRequest, ApplicationResponse } from '../api/types'
import {
  applicationSchema,
  documentHelp,
  EMPTY_APPLICATION,
  STEPS,
  type ApplicationFieldName,
  type ApplicationFormValues,
} from '../application/applicationSchema'
import { FormField } from '../components/FormField'
import { useApplicationResult } from '../context/applicationResult'

const ALL_FIELDS = STEPS.flatMap((step) => step.fields)

export function ApplicationPage() {
  const navigate = useNavigate()
  const { setResult } = useApplicationResult()
  const [stepIndex, setStepIndex] = useState(0)
  const [formErrors, setFormErrors] = useState<string[]>([])
  const headingRef = useRef<HTMLHeadingElement>(null)
  const {
    register,
    control,
    trigger,
    handleSubmit,
    getFieldState,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ApplicationFormValues, unknown, ApplicationRequest>({
    resolver: zodResolver(applicationSchema),
    defaultValues: EMPTY_APPLICATION,
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })
  const [employmentType, documentType] = useWatch({
    control,
    name: ['employmentType', 'documentType'],
  })
  const isLastStep = stepIndex === STEPS.length - 1

  // Once a field shows an error, check it again on every change.
  function recheck(name: ApplicationFieldName) {
    if (getFieldState(name).error) void trigger(name)
  }

  function field(name: ApplicationFieldName) {
    return {
      registration: register(name, {
        onChange: () => {
          recheck(name)
          if (name === 'documentType') recheck('documentNumber')
        },
      }),
      error: errors[name]?.message,
    }
  }

  // Renders the step at once, so there is something on the page to focus.
  function showStep(index: number, focusField?: ApplicationFieldName) {
    flushSync(() => setStepIndex(index))
    if (focusField) setFocus(focusField)
    else headingRef.current?.focus()
  }

  function showFirstError(names: string[]) {
    const first = ALL_FIELDS.find((name) => names.includes(name))
    if (first) showStep(STEPS.findIndex((step) => step.fields.includes(first)), first)
  }

  function showApiError({ message, fieldErrors }: ApiError) {
    const known = ALL_FIELDS.filter((name) => fieldErrors.some((error) => error.field === name))
    const unknown = fieldErrors.filter((error) => !ALL_FIELDS.some((name) => name === error.field))
    setFormErrors([message, ...unknown.map((error) => error.message)])
    for (const name of known) {
      const fieldError = fieldErrors.find((error) => error.field === name)
      setError(name, { type: 'server', message: fieldError?.message })
    }
    showFirstError(known)
  }

  async function send(request: ApplicationRequest) {
    let response: ApplicationResponse
    try {
      response = await submitApplication(request)
    } catch (error) {
      showApiError(error as ApiError) // The API client turns every failure into an ApiError.
      return
    }
    setResult(response)
    void navigate('/result')
  }

  async function handleFormSubmit(event: FormEvent) {
    event.preventDefault()
    setFormErrors([])
    if (isLastStep) {
      await handleSubmit(send, (invalid) => showFirstError(Object.keys(invalid)))()
    } else if (await trigger(STEPS[stepIndex].fields, { shouldFocus: true })) {
      showStep(stepIndex + 1)
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-md-8 col-lg-6">
        <h1>Apply for a credit card</h1>
        <p className="mb-1">
          Step {stepIndex + 1} of {STEPS.length}
        </p>
        <div className="progress mb-4" style={{ height: '0.5rem' }} aria-hidden="true">
          <div
            className="progress-bar"
            style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }}
          />
        </div>
        {formErrors.length > 0 && (
          <div className="alert alert-danger" role="alert">
            {formErrors.map((message, index) => (
              <div key={index}>{message}</div>
            ))}
          </div>
        )}
        <form noValidate onSubmit={(event) => void handleFormSubmit(event)}>
          <h2 className="h4 mb-3" ref={headingRef} tabIndex={-1} style={{ outline: 'none' }}>
            {STEPS[stepIndex].title}
          </h2>
          {stepIndex === 0 && (
            <>
              <FormField label="Full name" autoComplete="name" {...field('fullName')} />
              <FormField
                label="Date of birth"
                type="date"
                autoComplete="bday"
                {...field('dateOfBirth')}
              />
              <FormField label="Email" type="email" autoComplete="email" {...field('email')} />
              <FormField
                label="Phone"
                type="tel"
                autoComplete="tel"
                help="10 to 15 digits, with an optional + at the start"
                {...field('phone')}
              />
            </>
          )}
          {stepIndex === 1 && (
            <>
              <FormField
                label="Employment type"
                options={[
                  { value: 'SALARIED', label: 'Salaried' },
                  { value: 'SELF_EMPLOYED', label: 'Self-employed' },
                ]}
                {...field('employmentType')}
              />
              <FormField
                label={employmentType === 'SELF_EMPLOYED' ? 'Business name' : 'Employer name'}
                autoComplete="organization"
                {...field('employerName')}
              />
              <FormField
                label="Annual salary (USD)"
                inputMode="decimal"
                autoComplete="off"
                help="Numbers only, for example 50000"
                {...field('annualSalaryUsd')}
              />
              <FormField
                label="Number of existing credit cards"
                inputMode="numeric"
                autoComplete="off"
                help="Enter 0 if you have none"
                {...field('existingCardCount')}
              />
            </>
          )}
          {stepIndex === 2 && (
            <>
              <FormField
                label="Document type"
                options={[
                  { value: 'PASSPORT', label: 'Passport' },
                  { value: 'PAN', label: 'PAN' },
                ]}
                {...field('documentType')}
              />
              <FormField
                label="Document number"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                help={documentHelp(documentType)}
                {...field('documentNumber')}
              />
            </>
          )}
          <div className="d-flex justify-content-between mt-4">
            {stepIndex > 0 && (
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={isSubmitting}
                onClick={() => showStep(stepIndex - 1)}
              >
                Back
              </button>
            )}
            <button type="submit" className="btn btn-primary ms-auto" disabled={isSubmitting}>
              {isSubmitting && (
                <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
              )}
              {isSubmitting ? 'Sending…' : isLastStep ? 'Submit application' : 'Next'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
