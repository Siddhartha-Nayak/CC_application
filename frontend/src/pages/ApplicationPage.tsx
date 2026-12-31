import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { submitApplication } from '../api/client'
import { splitFieldErrors } from '../api/fieldErrors'
import type { ApiError, ApplicationRequest, ApplicationResponse } from '../api/types'
import {
  applicationSchema,
  documentHelp,
  EMPTY_APPLICATION,
  STEPS,
  type ApplicationFieldName,
  type ApplicationFormValues,
} from '../application/applicationSchema'
import { BlankCard } from '../components/BankCard'
import { FormField } from '../components/FormField'
import { SubmitButton } from '../components/SubmitButton'
import { useApplicationResult } from '../context/applicationResult'

const ALL_FIELDS = STEPS.flatMap((step) => step.fields)

export function ApplicationPage() {
  const navigate = useNavigate()
  const { setResult } = useApplicationResult()
  const [stepIndex, setStepIndex] = useState(0)
  const [formErrors, setFormErrors] = useState<string[]>([])
  const headingRef = useRef<HTMLHeadingElement>(null)
  const alertRef = useRef<HTMLDivElement>(null)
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
  const [fullName, employmentType, documentType] = useWatch({
    control,
    name: ['fullName', 'employmentType', 'documentType'],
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

  function showApiError(error: ApiError) {
    const { fields, messages } = splitFieldErrors(error, ALL_FIELDS)
    flushSync(() => setFormErrors(messages))
    alertRef.current?.focus()
    for (const { name, message } of fields) setError(name, { type: 'server', message })
    showFirstError(fields.map(({ name }) => name))
  }

  async function send(request: ApplicationRequest) {
    let response: ApplicationResponse
    try {
      response = await submitApplication(request)
    } catch (error) {
      showApiError(error as ApiError) // The API client turns every failure into an ApiError.
      return
    }
    setResult(response, request.fullName)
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
    <div className="screen">
      <div>
        <h1>Apply for a credit card</h1>
        <ol className="steps">
          {STEPS.map(({ title }, index) => (
            <li
              key={title}
              className={index < stepIndex ? 'is-done' : undefined}
              aria-current={index === stepIndex ? 'step' : undefined}
            >
              {title}
            </li>
          ))}
        </ol>
        {formErrors.length > 0 && (
          <div className="alert alert-danger" role="alert" ref={alertRef} tabIndex={-1}>
            {formErrors.map((message, index) => (
              <div key={index}>{message}</div>
            ))}
          </div>
        )}
        <form noValidate onSubmit={(event) => void handleFormSubmit(event)}>
          <div className="d-flex flex-wrap align-items-baseline justify-content-between mb-3">
            <h2 className="mb-0" ref={headingRef} tabIndex={-1}>
              {STEPS[stepIndex].title}
            </h2>
            <span className="text-body-secondary">
              Step {stepIndex + 1} of {STEPS.length}
            </span>
          </div>
          <div key={stepIndex} className="step-fields">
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
                label="Annual salary (₹)"
                inputMode="decimal"
                autoComplete="off"
                help="Numbers only. For ₹6,00,000, type 600000"
                {...field('annualSalaryInr')}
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
          </div>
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
            <SubmitButton
              label={isLastStep ? 'Submit application' : 'Next'}
              isSending={isSubmitting}
            />
          </div>
        </form>
      </div>
      <div className="screen-side wide-only">
        <BlankCard name={fullName} />
        <p className="text-body-secondary mt-4">A card is issued only if you are approved.</p>
      </div>
    </div>
  )
}
