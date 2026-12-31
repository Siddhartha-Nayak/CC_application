import type { CardType } from '../api/types'
import { CARD_NAMES } from './cardNames'

const FINISHES: Record<CardType, string> = {
  PLATINUM: 'finish-platinum',
  GOLD: 'finish-gold',
  VISA: 'finish-visa',
}

/** The card before a decision. It must not suggest a card type, a limit or an approval. */
export function BlankCard({ name }: { name?: string }) {
  return (
    <div className="bank-card" aria-hidden="true">
      <BlankFace name={name} />
    </div>
  )
}

function BlankFace({ name }: { name?: string }) {
  return (
    <div className="bank-card-face finish-blank">
      <div className="bank-card-print">
        <div className="bank-card-top">Tamarind Bank</div>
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
    <div className="bank-card">
      <div className={turns ? 'bank-card-turn' : undefined}>
        <div className={`bank-card-face ${FINISHES[cardType]}`}>
          <div className="bank-card-print">
            <div className="bank-card-top">
              <span>Tamarind Bank</span>
              <span className="bank-card-type">{CARD_NAMES[cardType]}</span>
            </div>
            <div className="bank-card-chip" aria-hidden="true" />
            <div>
              <p className="bank-card-number">
                <span className="visually-hidden">Card number </span>
                <span>{number}</span>
              </p>
              <p className="bank-card-name">{name}</p>
            </div>
          </div>
        </div>
        {turns && (
          <div className="bank-card-back" aria-hidden="true">
            <BlankFace name={name} />
          </div>
        )}
      </div>
    </div>
  )
}
