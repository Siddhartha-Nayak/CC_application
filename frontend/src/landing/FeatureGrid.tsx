import { motion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'
import { CardChip } from '../components/CardChip'
import { FINISHES } from '../components/finishes'
import { CARD_NAMES } from '../components/cardNames'
import { Reveal, RevealItem, SpotlightCard } from './motionKit'
import { SETTLE } from './springs'

// The parts below play when their card is first seen, and again on hover.
// SpotlightCard passes down the names "hidden", "play" and "replay".

const WORKFLOW = ['Apply', 'Score', 'Decision', 'Card']

function node(index: number): Variants {
  const transition = { ...SETTLE, delay: index * 0.28 }
  return {
    hidden: { scale: 0.85, opacity: 0.4 },
    play: { scale: 1, opacity: 1, transition },
    replay: { scale: [0.92, 1], opacity: 1, transition },
  }
}

function beam(index: number): Variants {
  const transition = { type: 'spring', stiffness: 45, damping: 15, delay: 0.12 + index * 0.28 } as const
  return {
    hidden: { x: '-100%' },
    play: { x: '250%', transition },
    replay: { x: ['-100%', '250%'], transition },
  }
}

function Workflow() {
  return (
    <div className="tw:flex tw:items-center" aria-hidden="true">
      {WORKFLOW.map((name, index) => (
        <div key={name} className={`tw:flex tw:items-center ${index > 0 ? 'tw:flex-1' : ''}`}>
          {index > 0 && (
            <div className="tw:relative tw:h-1 tw:min-w-3 tw:flex-1 tw:overflow-clip tw:bg-[#cfd8d4]">
              <motion.div
                className="tw:absolute tw:inset-y-0 tw:left-0 tw:w-2/5 tw:bg-moss"
                variants={beam(index - 1)}
              />
            </div>
          )}
          <motion.div
            className="tw:rounded-full tw:bg-pine tw:px-2.5 tw:py-2 tw:text-xs tw:font-semibold tw:text-white tw:sm:px-5 tw:sm:py-3 tw:sm:text-base"
            variants={node(index)}
          >
            {name}
          </motion.div>
        </div>
      ))}
    </div>
  )
}

// Limits from the decision table in the README.
const CARDS = [
  { cardType: 'VISA', limit: '$10,000' },
  { cardType: 'GOLD', limit: '$20,000' },
  { cardType: 'PLATINUM', limit: '$40,000' },
] as const

function CardLimits() {
  return (
    <ul className="tw:m-0 tw:grid tw:list-none tw:grid-cols-3 tw:gap-3 tw:p-0 tw:sm:gap-6">
      {CARDS.map(({ cardType, limit }, index) => {
        const transition = { ...SETTLE, delay: index * 0.12 }
        return (
          <li key={cardType}>
            <motion.div
              aria-hidden="true"
              className={`bank-card-face ${FINISHES[cardType]}`}
              variants={{
                hidden: { y: 36, rotate: -8 },
                play: { y: 0, rotate: 0, transition },
                replay: { y: [-14, 0], rotate: 0, transition },
              }}
            >
              <div className="bank-card-light" />
              <div className="bank-card-print">
                <CardChip />
              </div>
            </motion.div>
            <div className="tw:mt-4 tw:text-soft">{CARD_NAMES[cardType]}</div>
            <div className="tw:text-xl tw:font-semibold tw:tabular-nums">{limit}</div>
          </li>
        )
      })}
    </ul>
  )
}

function PinDots() {
  return (
    <div className="tw:flex tw:gap-3" aria-hidden="true">
      {[0, 1, 2, 3].map((index) => {
        const transition = { type: 'spring', stiffness: 320, damping: 14, delay: index * 0.14 } as const
        return (
          <div
            key={index}
            className="tw:flex tw:size-14 tw:items-center tw:justify-center tw:rounded-xl tw:bg-page"
          >
            <motion.div
              className="tw:size-4 tw:rounded-full tw:bg-moss"
              variants={{
                hidden: { scale: 0 },
                play: { scale: 1, transition },
                replay: { scale: [0, 1], transition },
              }}
            />
          </div>
        )
      })}
    </div>
  )
}

function AuditLog() {
  return (
    <div className="tw:grid tw:gap-2" aria-hidden="true">
      {['PIN change recorded', 'No PIN in the entry'].map((entry, index) => {
        const transition = { ...SETTLE, delay: 0.1 + index * 0.18 }
        return (
          <motion.div
            key={entry}
            className="tw:rounded-xl tw:bg-page tw:px-4 tw:py-3.5 tw:font-semibold"
            variants={{
              hidden: { x: -40, opacity: 0 },
              play: { x: 0, opacity: 1, transition },
              replay: { x: [-24, 0], opacity: 1, transition },
            }}
          >
            {entry}
          </motion.div>
        )
      })}
    </div>
  )
}

const FEATURES: { title: string; text: string; visual: ReactNode; wide?: boolean }[] = [
  {
    title: 'One request, one answer',
    text: 'Scoring, the decision and the card happen together, so you never end up half-approved.',
    visual: <Workflow />,
    wide: true,
  },
  {
    title: 'A PIN you choose',
    text: 'Replace the first-time PIN with four digits of your own.',
    visual: <PinDots />,
  },
  {
    title: 'A record of the change',
    text: 'Changing your PIN adds an entry to the audit log. The PIN itself is never in it.',
    visual: <AuditLog />,
  },
  {
    title: 'Three cards, three limits',
    text: 'Your credit score decides which one you can get.',
    visual: <CardLimits />,
    wide: true,
  },
]

export function FeatureGrid() {
  return (
    <section className="page-width tw:py-16 tw:lg:py-24">
      <Reveal className="tw:grid tw:gap-4 tw:lg:grid-cols-3" viewport={{ once: true, amount: 0.1 }}>
        <RevealItem className="tw:lg:col-span-3">
          <h2 className="section-heading tw:mb-4">What happens to your application</h2>
        </RevealItem>
        {FEATURES.map(({ title, text, visual, wide }) => (
          <RevealItem key={title} className={wide ? 'tw:lg:col-span-2' : undefined}>
            <SpotlightCard>
              <div className="tw:relative tw:flex tw:min-h-36 tw:flex-col tw:justify-center">{visual}</div>
              <div className="tw:relative">
                <h3 className="tw:text-xl tw:font-semibold">{title}</h3>
                <p className="tw:m-0 tw:max-w-md">{text}</p>
              </div>
            </SpotlightCard>
          </RevealItem>
        ))}
      </Reveal>
    </section>
  )
}
