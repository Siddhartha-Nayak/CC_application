import { motion, MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { IssuedCard } from '../components/BankCard'
import { FeatureGrid } from './FeatureGrid'
import './landing.css'
import {
  AuroraBackground,
  KineticHeadline,
  MagneticShimmerLink,
  Marquee,
  NumberTicker,
  Reveal,
  RevealItem,
} from './motionKit'
import { ScrollStory } from './ScrollStory'
import { SETTLE } from './springs'

// Real parts of this project. Not partners or customers.
const BUILT_WITH = [
  'React',
  'TypeScript',
  'Vite',
  'Tailwind CSS',
  'Motion',
  'Bootstrap',
  'Java',
  'Spring Boot',
  'H2',
  'JUnit',
  'Vitest',
]

// From back to front.
const HERO_CARDS = [
  { cardType: 'PLATINUM', x: '15%', y: '-26%', rotate: 12 },
  { cardType: 'GOLD', x: '7%', y: '-13%', rotate: 5 },
  { cardType: 'VISA', x: '0%', y: '0%', rotate: -2 },
] as const

const formatUsd = (value: number) => `$${value.toLocaleString('en-US')}`

// All from the business rules in the README.
const NUMBERS: { value: number; label: string; format?: (value: number) => string }[] = [
  { value: 40_000, label: 'highest credit limit, in US dollars', format: formatUsd },
  { value: 3, label: 'card types: Visa, Gold and Platinum' },
  { value: 3, label: 'steps in the application form' },
  { value: 3, label: 'failed attempts before a PIN change locks' },
]

export function LandingPage() {
  // This page is long. Without this, the form would open already scrolled down.
  useEffect(() => () => window.scrollTo(0, 0), [])

  return (
    <MotionConfig reducedMotion="user">
      <AuroraBackground>
        <div className="page-width tw:grid tw:items-center tw:gap-10 tw:py-10 tw:lg:grid-cols-[1.25fr_1fr] tw:lg:gap-16">
          <div>
            <KineticHeadline text="Apply for a credit card and get your answer in one sitting" />
            <Reveal className="tw:mt-6">
              <RevealItem>
                <p className="tw:mb-8 tw:max-w-md tw:text-xl tw:text-mint">
                  See your credit score and the decision straight after you send the form.
                </p>
              </RevealItem>
              <RevealItem className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-8 tw:gap-y-4">
                <MagneticShimmerLink to="/">Apply now</MagneticShimmerLink>
                <Link
                  to="/change-pin"
                  className="tw:inline-flex tw:min-h-11 tw:items-center tw:text-white tw:focus-visible:outline-white"
                >
                  Change your PIN
                </Link>
              </RevealItem>
            </Reveal>
          </div>
          <div aria-hidden="true" className="tw:relative tw:mt-8 tw:mr-[14%] tw:max-w-sm tw:lg:mt-0">
            {HERO_CARDS.map(({ cardType, ...place }, index) => (
              <motion.div
                key={cardType}
                className={index < HERO_CARDS.length - 1 ? 'tw:absolute tw:inset-0' : undefined}
                initial={{ opacity: 0, x: '0%', y: '50%', rotate: 0 }}
                animate={{ opacity: 1, ...place }}
                transition={{ ...SETTLE, delay: 0.3 + index * 0.12 }}
              >
                <IssuedCard cardType={cardType} number="•••• •••• •••• 0002" name="Your name" />
              </motion.div>
            ))}
          </div>
        </div>
      </AuroraBackground>

      <section className="tw:py-16">
        <Reveal>
          <RevealItem>
            <h2 className="page-width tw:mb-6 tw:text-center tw:text-xl tw:font-semibold">
              Built with
            </h2>
          </RevealItem>
          <RevealItem>
            <Marquee items={BUILT_WITH} label="Technologies" />
          </RevealItem>
        </Reveal>
      </section>

      <ScrollStory />
      <FeatureGrid />

      <section className="tw:bg-pine tw:py-20 tw:text-white" aria-label="The application in numbers">
        <Reveal className="page-width tw:grid tw:grid-cols-3 tw:gap-x-5 tw:gap-y-10 tw:lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          {NUMBERS.map(({ value, label, format }) => (
            <RevealItem key={label} className="tw:first:col-span-3 tw:lg:first:col-span-1">
              <div className="tw:text-5xl tw:font-bold tw:lg:text-7xl">
                <NumberTicker value={value} format={format} />
              </div>
              <div className="tw:mt-2 tw:max-w-48 tw:text-mint">{label}</div>
            </RevealItem>
          ))}
        </Reveal>
      </section>

      <section className="page-width tw:py-24 tw:lg:py-32">
        <Reveal className="tw:flex tw:flex-col tw:items-start tw:gap-8">
          <RevealItem>
            <h2 className="tw:m-0 tw:max-w-2xl tw:text-4xl tw:font-bold tw:lg:text-6xl">
              Ready to see your decision?
            </h2>
          </RevealItem>
          <RevealItem>
            <MagneticShimmerLink to="/">Apply now</MagneticShimmerLink>
          </RevealItem>
        </Reveal>
      </section>
    </MotionConfig>
  )
}
