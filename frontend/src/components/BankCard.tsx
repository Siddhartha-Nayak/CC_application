import type { PointerEvent, ReactNode } from 'react'
import type { CardType } from '../api/types'
import { CardChip } from './CardChip'
import { CARD_NAMES } from './cardNames'
import { CredoraMark } from './CredoraMark'
import { FINISHES } from './finishes'

/** The card before a decision. It must not suggest a card type, a limit or an approval. */
export function BlankCard({ name }: { name?: string }) {
  return (
    <TiltingCard hidden>
      <BlankFace name={name} />
    </TiltingCard>
  )
}

/** Leans towards the mouse and moves the light across the card. The styles do the rest. */
function TiltingCard({ children, hidden }: { children: ReactNode; hidden?: boolean }) {
  function lean(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    const { style } = event.currentTarget
    style.setProperty('--lean-x', String((event.clientX - box.left) / box.width - 0.5))
    style.setProperty('--lean-y', String((event.clientY - box.top) / box.height - 0.5))
  }

  function rest(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.removeProperty('--lean-x')
    event.currentTarget.style.removeProperty('--lean-y')
  }

  return (
    <div className="bank-card" aria-hidden={hidden} onPointerMove={lean} onPointerLeave={rest}>
      <div className="bank-card-tilt">{children}</div>
    </div>
  )
}

function Brand() {
  return (
    <span className="bank-card-brand">
      <CredoraMark />
      Credora
    </span>
  )
}

function BlankFace({ name }: { name?: string }) {
  return (
    <div className="bank-card-face finish-blank">
      <div className="bank-card-light" />
      <div className="bank-card-print">
        <Brand />
        <p className="bank-card-name">{name}</p>
      </div>
    </div>
  )
}

interface IssuedCardProps {
  cardType: CardType
  /** The text to print, already grouped or masked. */
  number: string
  name?: string
  /** Starts as the blank card and turns over once. */
  turns?: boolean
}

export function IssuedCard({ cardType, number, name, turns = false }: IssuedCardProps) {
  return (
    <TiltingCard>
      <div className={turns ? 'bank-card-turn' : undefined}>
        <div className={`bank-card-face ${FINISHES[cardType]}`}>
          <div className="bank-card-light" />
          <div className="bank-card-print">
            <Brand />
            <div className="bank-card-contacts" aria-hidden="true">
              <CardChip />
              <svg className="bank-card-waves" viewBox="0 0 20 24">
                <path d="M3 8q2.5 4 0 8M8 5q4.5 7 0 14M13 2q6.5 10 0 20" />
              </svg>
            </div>
            <p className="bank-card-number">
              <span className="visually-hidden">Card number </span>
              <span>{number}</span>
            </p>
            <div className="bank-card-bottom">
              <p className="bank-card-name">{name}</p>
              <span className="bank-card-type">{CARD_NAMES[cardType]}</span>
            </div>
          </div>
        </div>
        {turns && (
          <div className="bank-card-back" aria-hidden="true">
            <BlankFace name={name} />
          </div>
        )}
      </div>
    </TiltingCard>
  )
}
