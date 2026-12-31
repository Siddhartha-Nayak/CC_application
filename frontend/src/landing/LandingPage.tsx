import { MotionConfig } from 'motion/react'
import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { formatUsd } from '../components/formatUsd'
import { CardRange } from './CardRange'
import { FeatureGrid } from './FeatureGrid'
import { Hero } from './HeroCards'
import './landing.css'
import {
  KineticHeadline,
  MagneticShimmerLink,
  Marquee,
  NumberTicker,
  Reveal,
  RevealItem,
} from './motionKit'
import { ScrollStory } from './ScrollStory'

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
  'PostgreSQL',
  'JUnit',
  'Vitest',
]

// All from the business rules in the README.
const NUMBERS: { value: number; label: string; format?: (value: number) => string }[] = [
  { value: 40_000, label: 'highest credit limit', format: formatUsd },
  { value: 3, label: 'card types: Visa, Gold and Platinum' },
  { value: 3, label: 'steps in the application form' },
  { value: 3, label: 'failed attempts before a PIN change locks' },
]

export function LandingPage() {
  // This page is long. Without this, the form would open already scrolled down.
  useEffect(() => () => window.scrollTo(0, 0), [])

  // The links in the header lead to a section of this page. The key changes on every click.
  const { hash, key } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash, key])

  return (
    <MotionConfig reducedMotion="user">
      <Hero>
        <KineticHeadline text="Apply for a credit card and get your answer in one sitting" />
        <Reveal className="tw:mt-4">
          <RevealItem>
            <p className="tw:mb-8 tw:max-w-md tw:text-lg tw:text-mint">
              See your credit score and the decision straight after you send the form.
            </p>
          </RevealItem>
          <RevealItem className="tw:flex tw:flex-wrap tw:items-center tw:gap-x-6 tw:gap-y-4">
            <MagneticShimmerLink to="/">Apply now</MagneticShimmerLink>
            <Link
              to="/change-pin"
              className="tw:inline-flex tw:min-h-11 tw:items-center tw:text-white tw:focus-visible:outline-white"
            >
              Change your PIN
            </Link>
          </RevealItem>
          <RevealItem>
            <ul className="hero-facts">
              <li>Limits up to $40,000</li>
              <li>PAN or passport accepted</li>
              <li>You choose your own PIN</li>
            </ul>
          </RevealItem>
        </Reveal>
      </Hero>

      <div id="how-it-works">
        <ScrollStory />
      </div>
      <CardRange />
      <FeatureGrid />

      <section className="tw:bg-pine tw:py-16 tw:text-white" aria-label="The application in numbers">
        <Reveal className="page-width tw:grid tw:grid-cols-3 tw:gap-x-4 tw:gap-y-8 tw:lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          {NUMBERS.map(({ value, label, format }) => (
            <RevealItem key={label} className="tw:first:col-span-3 tw:lg:first:col-span-1">
              <div className="tw:text-4xl tw:font-bold tw:lg:text-5xl">
                <NumberTicker value={value} format={format} />
              </div>
              <div className="tw:mt-2 tw:max-w-48 tw:text-mint">{label}</div>
            </RevealItem>
          ))}
        </Reveal>
      </section>

      <section className="page-width tw:py-16 tw:lg:py-24">
        <Reveal className="tw:flex tw:flex-col tw:items-center tw:gap-6 tw:text-center">
          <RevealItem>
            <h2 className="section-heading tw:m-0">
              Ready to see your decision?
            </h2>
          </RevealItem>
          <RevealItem>
            <MagneticShimmerLink to="/">Apply now</MagneticShimmerLink>
          </RevealItem>
        </Reveal>
      </section>

      <section className="tw:border-0 tw:border-t tw:border-solid tw:border-[#d5ddd9] tw:py-12">
        <Reveal>
          <RevealItem>
            <h2 className="page-width tw:mb-4 tw:text-center">
              Built with
            </h2>
          </RevealItem>
          <RevealItem>
            <Marquee items={BUILT_WITH} label="Technologies" />
          </RevealItem>
        </Reveal>
      </section>
    </MotionConfig>
  )
}
