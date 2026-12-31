import type { CardType } from '../api/types'
import { IssuedCard } from '../components/BankCard'
import { CARD_NAMES } from '../components/cardNames'
import { Reveal, RevealItem } from './motionKit'

interface CardFacts {
  cardType: CardType
  /** Sample name on the picture. */
  name: string
  number: string
  limit: string
  score: string
  reason: string
}

// Limits and scores from the business rules in the README.
const CARDS: CardFacts[] = [
  {
    cardType: 'VISA',
    name: 'Priya Nair',
    number: '4000 2468 1357 9012',
    limit: '₹1,00,000',
    score: '150 to 299',
    reason: 'A salary of ₹5 to ₹20 lakh a year',
  },
  {
    cardType: 'GOLD',
    name: 'Arjun Mehta',
    number: '4000 8642 9753 1086',
    limit: '₹2,00,000',
    score: '300 to 499',
    reason: 'People with 2 or more credit cards',
  },
  {
    cardType: 'PLATINUM',
    name: 'Asha Verma',
    number: '4000 1234 5678 9010',
    limit: '₹4,00,000',
    score: '500 and above',
    reason: 'A salary above ₹20 lakh a year',
  },
]

export function CardRange() {
  return (
    <section id="cards" className="page-width tw:pt-16 tw:lg:pt-24">
      <Reveal viewport={{ once: true, amount: 0.1 }}>
        <RevealItem>
          <h2 className="section-heading tw:mb-2">Three cards, three limits</h2>
          <p className="tw:mb-8 tw:max-w-xl tw:text-lg tw:text-soft">
            You apply once. Your credit score decides which card you can get.
          </p>
        </RevealItem>
        <div className="tw:grid tw:gap-12 tw:md:grid-cols-3 tw:md:gap-8">
          {CARDS.map(({ cardType, name, number, limit, score, reason }) => (
            <RevealItem key={cardType}>
              <div aria-hidden="true">
                <IssuedCard cardType={cardType} number={number} name={name} />
              </div>
              <h3 className="tw:mt-8 tw:mb-3 tw:text-xl tw:font-semibold">{CARD_NAMES[cardType]}</h3>
              <dl className="card-facts">
                <div>
                  <dt>Credit limit</dt>
                  <dd>{limit}</dd>
                </div>
                <div>
                  <dt>Credit score</dt>
                  <dd>{score}</dd>
                </div>
                <div>
                  <dt>Usually for</dt>
                  <dd>{reason}</dd>
                </div>
              </dl>
            </RevealItem>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
