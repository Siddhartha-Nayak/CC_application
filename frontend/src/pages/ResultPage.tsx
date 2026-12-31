import { useEffect, useRef } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { ApplicationResponse, ApplicationStatus } from '../api/types'
import { IssuedCard } from '../components/BankCard'
import { CARD_NAMES } from '../components/cardNames'
import { useApplicationResult } from '../context/applicationResult'

const OUTCOMES: Record<ApplicationStatus, { title: string; message: string }> = {
  APPROVED: {
    title: 'Your application is approved',
    message: 'Congratulations! Your new credit card is ready.',
  },
  DOCUMENTS_REQUIRED: {
    title: 'We need more documents',
    message:
      'We cannot decide on your application yet. We need additional documents from you before we can continue.',
  },
  REJECTED: {
    title: 'We cannot offer you a card',
    message:
      'Thank you for applying. We are sorry, but we cannot offer you a credit card at this time.',
  },
}

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
})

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
  const { result, cardholderName } = useApplicationResult()
  // The result is kept in memory only, so it is gone after a refresh.
  return result ? <Result result={result} name={cardholderName} /> : <Navigate to="/" replace />
}

function Result({ result, name }: { result: ApplicationResponse; name?: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])
  const { status, score, cardType, creditLimitUsd, cardNumber, firstTimePin } = result
  const outcome = OUTCOMES[status]
  const hasCard =
    status === 'APPROVED' && cardType && creditLimitUsd !== null && cardNumber && firstTimePin

  const scoreText = (
    <>
      <h2>Your credit score: {score}</h2>
      <p>{explainScore(result)}</p>
    </>
  )

  return (
    <div className="screen screen-result">
      <div>
        <h1 ref={headingRef} tabIndex={-1}>
          {outcome.title}
        </h1>
        <p className="lead-text mb-0">{outcome.message}</p>
      </div>
      {hasCard ? (
        <>
          <section className="screen-side" aria-label="Your new card">
            <IssuedCard
              cardType={cardType}
              number={cardNumber.replace(/(.{4})(?=.)/g, '$1 ')}
              name={name}
              turns
            />
            <dl className="card-details">
              <div>
                <dt>Credit limit</dt>
                <dd>{usd.format(creditLimitUsd)}</dd>
              </div>
              <div>
                <dt>First-time PIN</dt>
                <dd>{firstTimePin}</dd>
              </div>
            </dl>
          </section>
          <div>
            <p>
              <strong>Your first-time PIN is shown only once.</strong> Note it down with your card
              number before you close or refresh this page. You need both to set your own PIN.
            </p>
            <Link className="btn btn-primary mt-2 mb-5" to="/change-pin">
              Change your PIN
            </Link>
            {scoreText}
          </div>
        </>
      ) : (
        <div className="screen-side panel">{scoreText}</div>
      )}
    </div>
  )
}
