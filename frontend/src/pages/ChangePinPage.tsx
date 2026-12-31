import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { useForm } from 'react-hook-form'
import { changePin } from '../api/client'
import { splitFieldErrors } from '../api/fieldErrors'
import type { ApiError, PinChangeRequest } from '../api/types'
import { IssuedCard } from '../components/BankCard'
import { FormField } from '../components/FormField'
import { SubmitButton } from '../components/SubmitButton'
import { useApplicationResult } from '../context/applicationResult'
import {
  EMPTY_PIN_CHANGE,
  PIN_CHANGE_FIELDS,
  pinChangeSchema,
  type PinChangeFieldName,
  type PinChangeFormValues,
} from '../pin/pinChangeSchema'

const PIN_INPUT = {
  type: 'password',
  inputMode: 'numeric',
  maxLength: 4,
  autoComplete: 'off',
} as const

const CARD_LOCKED = 423

// The PIN checks compare fields, so a change in one can settle an error on the next.
const COMPARED_WITH: Partial<Record<PinChangeFieldName, PinChangeFieldName>> = {
  firstTimePin: 'newPin',
  newPin: 'confirmPin',
}

interface Notice {
  isError: boolean
  messages: string[]
}

export function ChangePinPage() {
  const { result, cardholderName, setResult } = useApplicationResult()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [isLocked, setIsLocked] = useState(false)
  const noticeRef = useRef<HTMLDivElement>(null)
  const {
    register,
    trigger,
    handleSubmit,
    getFieldState,
    setValue,
    setError,
    setFocus,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PinChangeFormValues, unknown, PinChangeRequest>({
    resolver: zodResolver(pinChangeSchema),
    defaultValues: { ...EMPTY_PIN_CHANGE, cardNumber: result?.cardNumber ?? '' },
    reValidateMode: 'onSubmit',
    shouldFocusError: false,
  })

  // Once a field shows an error, check it again on every change.
  function recheck(name: PinChangeFieldName | undefined) {
    if (name && getFieldState(name).error) void trigger(name)
  }

  function field(name: PinChangeFieldName) {
    return {
      registration: register(name, {
        onChange: () => {
          recheck(name)
          recheck(COMPARED_WITH[name])
        },
      }),
      error: errors[name]?.message,
    }
  }

  function focusFirst(names: string[]) {
    const first = PIN_CHANGE_FIELDS.find((name) => names.includes(name))
    if (first) setFocus(first)
  }

  // Renders the message at once, so it can take the focus.
  function showNotice(next: Notice) {
    flushSync(() => setNotice(next))
    noticeRef.current?.focus()
  }

  function showApiError(error: ApiError) {
    for (const name of ['firstTimePin', 'newPin', 'confirmPin'] as const) setValue(name, '')
    const { fields, messages } = splitFieldErrors(error, PIN_CHANGE_FIELDS)
    for (const { name, message } of fields) setError(name, { type: 'server', message })
    if (error.status === CARD_LOCKED) setIsLocked(true)
    showNotice({ isError: true, messages })
    focusFirst(fields.map(({ name }) => name))
  }

  async function send(request: PinChangeRequest) {
    try {
      await changePin(request)
    } catch (error) {
      showApiError(error as ApiError) // The API client turns every failure into an ApiError.
      return
    }
    reset(EMPTY_PIN_CHANGE)
    setResult(null) // The card number and first-time PIN are no longer needed.
    showNotice({ isError: false, messages: ['Your PIN is changed. Use your new PIN from now on.'] })
  }

  async function handleFormSubmit(event: FormEvent) {
    event.preventDefault()
    setNotice(null)
    await handleSubmit(send, (invalid) => focusFirst(Object.keys(invalid)))()
  }

  return (
    <div className="screen">
      <div>
        <h1>Change your PIN</h1>
        <p className="lead-text mb-4">Replace the first-time PIN you received with your card with a PIN of your own.</p>
        {notice && (
          <div
            className={`alert ${notice.isError ? 'alert-danger' : 'alert-success'}`}
            role={notice.isError ? 'alert' : 'status'}
            ref={noticeRef}
            tabIndex={-1}
          >
            {notice.messages.map((message, index) => (
              <div key={index}>{message}</div>
            ))}
          </div>
        )}
        <form noValidate onSubmit={(event) => void handleFormSubmit(event)}>
          <fieldset disabled={isLocked}>
            <FormField
              label="Card number"
              inputMode="numeric"
              autoComplete="off"
              {...field('cardNumber')}
            />
            <FormField
              label="Document number"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              help="The passport or PAN number you applied with"
              {...field('documentNumber')}
            />
            <FormField label="First-time PIN" {...PIN_INPUT} {...field('firstTimePin')} />
            <FormField label="New PIN" help="4 digits" {...PIN_INPUT} {...field('newPin')} />
            <FormField label="Confirm new PIN" {...PIN_INPUT} {...field('confirmPin')} />
            <div className="d-flex mt-4">
              <SubmitButton label="Change PIN" isSending={isSubmitting} />
            </div>
          </fieldset>
        </form>
      </div>
      <div className="screen-side">
        {result?.cardType && result.cardNumber && (
          <div className="wide-only mb-4">
            <IssuedCard
              cardType={result.cardType}
              number={`•••• •••• •••• ${result.cardNumber.slice(-4)}`}
              name={cardholderName}
            />
          </div>
        )}
        <div className="panel">
          <h2>What you need</h2>
          <p>
            Your card number, the first-time PIN shown when you were approved, and the document
            number you applied with.
          </p>
          <p>The PIN change locks after 3 failed attempts.</p>
        </div>
      </div>
    </div>
  )
}
