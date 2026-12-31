import { useEffect, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { ApplicationResponse, ApplicationStatus } from '../api/types'
import { CardGraphic } from '../components/CardGraphic'
import { CARD_NAMES } from '../components/cardNames'
import { useApplicationResult } from '../context/applicationResult'

const OUTCOMES: Record<ApplicationStatus, { title: string; message: string; alert: string }> = {
  APPROVED: {
    title: 'Your application is approved',
    message: 'Congratulations! Your new credit card is ready.',
    alert: 'alert-success',
  },
  DOCUMENTS_REQUIRED: {
    title: 'We need more documents',
    message:
      'We cannot decide on your application yet. We need additional documents from you before we can continue.',
    alert: 'alert-warning',
  },
  REJECTED: {
    title: 'We cannot offer you a card',
    message:
      'Thank you for applying. We are sorry, but we cannot offer you a credit card at this time.',
    alert: 'alert-secondary',
  },
}

// Says only what the score led to. The response does not say how the score was reached.
function explainScore({ status, cardType }: ApplicationResponse): string {
  if (status === 'APPROVED') {
    return cardType
      ? `This score qualifies for our ${CARD_NAMES[cardType]} card.`
      : 'This score qualifies for a card.'
  }
  if (status === 'DOCUMENTS_REQUIRED') {
    return 'This score is not high enough for us to approve a card without more documents.'
  }
  return 'This score is below the level we need to offer a card.'
}

export function ResultPage() {
  const { result } = useApplicationResult()
  // The result is kept in memory only, so it is gone after a refresh.
  return result ? <Result result={result} /> : <Navigate to="/" replace />
}

function Result({ result }: { result: ApplicationResponse }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])
  const { status, score, cardType, creditLimitUsd, cardNumber, firstTimePin } = result
  const outcome = OUTCOMES[status]
  const hasCard =
    status === 'APPROVED' && cardType && creditLimitUsd !== null && cardNumber && firstTimePin

  return (
    <div className="row justify-content-center">
      <div className="col-md-8 col-lg-6">
        <h1 className="h2" ref={headingRef} tabIndex={-1} style={{ outline: 'none' }}>
          {outcome.title}
        </h1>
        <div className={`alert ${outcome.alert}`}>{outcome.message}</div>
        {hasCard && (
          <>
            <CardGraphic {...{ cardType, creditLimitUsd, cardNumber, firstTimePin }} />
            <p>
              <strong>Your first-time PIN is shown only once.</strong> Note it down with your card
              number before you close or refresh this page. You need both to set your own PIN.
            </p>
            <Link className="btn btn-primary mb-4" to="/change-pin">
              Change your PIN
            </Link>
          </>
        )}
        <h2 className="h5">Your credit score: {score}</h2>
        <p>{explainScore(result)}</p>
      </div>
    </div>
  )
}
