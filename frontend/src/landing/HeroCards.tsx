import { motion, useReducedMotion, useSpring } from 'motion/react'
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { CardType } from '../api/types'
import { IssuedCard } from '../components/BankCard'
import { CARD_NAMES } from '../components/cardNames'
import { CardDust } from './CardDust'
import { SETTLE } from './springs'

// Limits from the decision table in the README.
const CARDS: { cardType: CardType; limit: string }[] = [
  { cardType: 'PLATINUM', limit: '₹4,00,000' },
  { cardType: 'GOLD', limit: '₹2,00,000' },
  { cardType: 'VISA', limit: '₹1,00,000' },
]

// Where a card floats, from the front one to the back one.
const PLACES = [
  { x: '0%', y: '0%', z: 0, rotateZ: -4 },
  { x: '9%', y: '-24%', z: -90, rotateZ: 3 },
  { x: '18%', y: '-46%', z: -180, rotateZ: 10 },
]

/** The dark first screen: text on the left, three floating cards on the right. */
export function Hero({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  const [picked, setPicked] = useState<number>()
  const front = picked ?? 0
  const [paused, setPaused] = useState(false)
  const frontRef = useRef<HTMLDivElement>(null)
  const rotateX = useSpring(10, { stiffness: 60, damping: 16 })
  const rotateY = useSpring(-16, { stiffness: 60, damping: 16 })

  function lean(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    const across = (event.clientX - box.left) / box.width - 0.5
    const down = (event.clientY - box.top) / box.height - 0.5
    rotateX.set(10 - down * 16)
    rotateY.set(-16 + across * 26)
    event.currentTarget.style.setProperty('--lean-x', String(across))
  }

  return (
    <section className="hero" onPointerMove={lean}>
      <div className="page-width hero-columns">
        <div>{children}</div>
        <div>
          <motion.div className="hero-cards" style={{ rotateX, rotateY, transformPerspective: 1100 }} aria-hidden="true">
            {CARDS.map(({ cardType }, index) => {
              const place = (index - front + CARDS.length) % CARDS.length
              return (
                <motion.div
                  key={cardType}
                  ref={place === 0 ? frontRef : undefined}
                  className="hero-card"
                  style={{ zIndex: CARDS.length - place }}
                  initial={{ opacity: 0, x: '0%', y: '0%', z: -40, rotateZ: -4 }}
                  animate={{ opacity: 1, ...PLACES[place] }}
                  // At first the cards wait for the dust to gather.
                  transition={{ ...SETTLE, delay: picked === undefined && !reduced ? 0.8 + place * 0.12 : 0 }}
                >
                  <div className="hero-float" data-paused={paused} style={{ animationDelay: `${index * -2.3}s` }}>
                    <IssuedCard cardType={cardType} number="4000 1234 5678 9010" name="Asha Verma" />
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
          <div className="hero-picker" role="group" aria-label="Show a card">
            {CARDS.map(({ cardType, limit }, index) => (
              <button
                key={cardType}
                type="button"
                aria-pressed={index === front}
                onClick={() => setPicked(index)}
              >
                <strong>{CARD_NAMES[cardType]}</strong>
                <span>{limit} limit</span>
              </button>
            ))}
          </div>
          {!reduced && (
            <button type="button" className="hero-pause" onClick={() => setPaused((current) => !current)}>
              {paused ? 'Play motion' : 'Pause motion'}
            </button>
          )}
        </div>
      </div>
      {!reduced && <CardDust cardRef={frontRef} cardType={CARDS[front].cardType} paused={paused} />}
    </section>
  )
}
