import type { CardType } from '../api/types'
import { CARD_NAMES } from './cardNames'

// Dark enough for white text on all three.
const CARD_COLOURS: Record<CardType, string> = {
  PLATINUM: '#3d4650',
  GOLD: '#7a5a00',
  VISA: '#123c8c',
}

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
})

interface Props {
  cardType: CardType
  creditLimitUsd: number
  cardNumber: string
  firstTimePin: string
}

export function CardGraphic({ cardType, creditLimitUsd, cardNumber, firstTimePin }: Props) {
  return (
    <section
      aria-label="Your new card"
      className="rounded-4 shadow p-4 mb-3 text-white"
      style={{ backgroundColor: CARD_COLOURS[cardType], maxWidth: '24rem' }}
    >
      <p className="h4 mb-4">{CARD_NAMES[cardType]}</p>
      <dl className="mb-0">
        <dt className="small fw-normal">Card number</dt>
        <dd className="fs-5 font-monospace text-nowrap">{cardNumber.replace(/(.{4})(?=.)/g, '$1 ')}</dd>
        <div className="d-flex justify-content-between">
          <div>
            <dt className="small fw-normal">Credit limit</dt>
            <dd className="fs-5 mb-0">{usd.format(creditLimitUsd)}</dd>
          </div>
          <div>
            <dt className="small fw-normal">First-time PIN</dt>
            <dd className="fs-5 mb-0 font-monospace">{firstTimePin}</dd>
          </div>
        </div>
      </dl>
    </section>
  )
}
