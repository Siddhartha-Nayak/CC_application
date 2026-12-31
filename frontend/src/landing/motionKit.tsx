import {
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type HTMLMotionProps,
} from 'motion/react'
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { FOLLOW, ONCE, RISE, STAGGER } from './springs'

const MotionLink = motion.create(Link)

/** Shows its <RevealItem> children one after another, once, when it scrolls into view. */
export function Reveal({ children, ...props }: HTMLMotionProps<'div'>) {
  return (
    <motion.div initial="hidden" whileInView="shown" viewport={ONCE} variants={STAGGER} {...props}>
      {children}
    </motion.div>
  )
}

export function RevealItem({ children, ...props }: HTMLMotionProps<'div'>) {
  return (
    <motion.div variants={RISE} {...props}>
      {children}
    </motion.div>
  )
}

/** Each word springs up from behind the line below it. */
export function KineticHeadline({ text }: { text: string }) {
  return (
    <motion.h1
      className="tw:m-0 tw:text-[length:var(--text-display)] tw:leading-[1.1] tw:font-bold tw:text-white"
      initial="hidden"
      animate="shown"
      variants={STAGGER}
    >
      {text.split(' ').map((word, index) => (
        <span key={index}>
          <span className="tw:inline-block tw:overflow-clip tw:pb-[0.12em] tw:-mb-[0.12em]">
            <motion.span
              className="tw:inline-block"
              variants={{
                hidden: { y: '115%', rotate: 5 },
                shown: { y: 0, rotate: 0, transition: { type: 'spring', stiffness: 170, damping: 20 } },
              }}
            >
              {word}
            </motion.span>
          </span>{' '}
        </span>
      ))}
    </motion.h1>
  )
}

/** Leans towards the pointer. A light passes across it when it appears and on hover. */
export function MagneticShimmerLink({ to, children }: { to: string; children: ReactNode }) {
  const reduced = useReducedMotion()
  const x = useSpring(0, FOLLOW)
  const y = useSpring(0, FOLLOW)

  function pull(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    x.set((event.clientX - box.left - box.width / 2) * 0.25)
    y.set((event.clientY - box.top - box.height / 2) * 0.35)
  }

  function release() {
    x.set(0)
    y.set(0)
  }

  return (
    <MotionLink
      to={to}
      className="tw:relative tw:inline-flex tw:min-h-12 tw:items-center tw:overflow-clip tw:rounded-lg tw:bg-sand tw:px-6 tw:font-semibold tw:text-ink tw:no-underline tw:focus-visible:outline-3 tw:focus-visible:outline-offset-4 tw:focus-visible:outline-white"
      style={{ x, y }}
      onPointerMove={pull}
      onPointerLeave={release}
      initial="rest"
      animate="pass"
      whileHover="again"
      whileTap={{ scale: 0.96 }}
    >
      <motion.span
        aria-hidden="true"
        className="tw:absolute tw:inset-y-0 tw:left-0 tw:w-1/2 tw:-skew-x-12 tw:bg-linear-to-r tw:from-transparent tw:via-white/80 tw:to-transparent"
        variants={{
          rest: { x: '-130%' },
          pass: { x: '330%', transition: { type: 'spring', stiffness: 28, damping: 14, delay: 0.9 } },
          again: { x: ['-130%', '330%'], transition: { type: 'spring', stiffness: 28, damping: 14 } },
        }}
      />
      <span className="tw:relative">{children}</span>
    </MotionLink>
  )
}

/** An endless row. It slows down under the pointer and can be paused. */
export function Marquee({ items, label }: { items: string[]; label: string }) {
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const viewRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLUListElement>(null)
  const inView = useInView(viewRef)
  const x = useMotionValue(0)
  const speed = useSpring(60, { stiffness: 80, damping: 20 })
  const still = Boolean(reduced) || paused

  useEffect(() => speed.set(still ? 0 : 60), [speed, still])
  useAnimationFrame((_, delta) => {
    const width = rowRef.current?.offsetWidth
    if (!width || !inView) return
    // Limits the step, so returning to a background tab does not make the row jump.
    x.set((x.get() - (speed.get() * Math.min(delta, 64)) / 1000) % width)
  })

  if (reduced) {
    return (
      <ul
        aria-label={label}
        className="tw:m-0 tw:flex tw:list-none tw:flex-wrap tw:justify-center tw:gap-x-10 tw:gap-y-3 tw:p-0"
      >
        {items.map((item) => (
          <li key={item} className="tw:text-xl tw:font-semibold tw:text-soft">
            {item}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div>
      <div
        ref={viewRef}
        className="tw:overflow-clip tw:mask-x-from-85%"
        onPointerEnter={() => !paused && speed.set(15)}
        onPointerLeave={() => !paused && speed.set(60)}
      >
        <motion.div className="tw:flex tw:w-max" style={{ x }}>
          {[0, 1, 2].map((copy) => (
            <ul
              key={copy}
              ref={copy === 0 ? rowRef : undefined}
              aria-label={copy === 0 ? label : undefined}
              aria-hidden={copy > 0}
              className="tw:m-0 tw:flex tw:shrink-0 tw:list-none tw:p-0"
            >
              {items.map((item) => (
                <li
                  key={item}
                  className="tw:px-6 tw:text-xl tw:font-semibold tw:whitespace-nowrap tw:text-soft"
                >
                  {item}
                </li>
              ))}
            </ul>
          ))}
        </motion.div>
      </div>
      <div className="tw:mt-2 tw:text-center">
        <button
          type="button"
          className="btn btn-link"
          onClick={() => setPaused((current) => !current)}
        >
          {paused ? 'Move the list' : 'Pause the list'}
        </button>
      </div>
    </div>
  )
}

/** Tilts towards the pointer, with a light under it. */
export function SpotlightCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduced = useReducedMotion()
  const rotateX = useSpring(0, FOLLOW)
  const rotateY = useSpring(0, FOLLOW)
  const lightX = useSpring(0, FOLLOW)
  const lightY = useSpring(0, FOLLOW)
  const light = useSpring(0, { stiffness: 160, damping: 26 })

  function follow(event: PointerEvent<HTMLElement>) {
    if (reduced || event.pointerType === 'touch') return
    const box = event.currentTarget.getBoundingClientRect()
    const left = event.clientX - box.left
    const top = event.clientY - box.top
    rotateX.set((0.5 - top / box.height) * 7)
    rotateY.set((left / box.width - 0.5) * 7)
    lightX.set(left)
    lightY.set(top)
    light.set(1)
  }

  function release() {
    rotateX.set(0)
    rotateY.set(0)
    light.set(0)
  }

  return (
    <motion.article
      className={`tw:relative tw:flex tw:h-full tw:flex-col tw:justify-between tw:gap-6 tw:overflow-clip tw:rounded-2xl tw:border tw:border-solid tw:border-[#d5ddd9] tw:bg-white tw:p-6 ${className}`}
      style={{ rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={follow}
      onPointerLeave={release}
      initial="hidden"
      whileInView="play"
      whileHover="replay"
      viewport={ONCE}
    >
      <motion.div
        aria-hidden="true"
        className="tw:pointer-events-none tw:absolute tw:-top-48 tw:-left-48 tw:size-96 tw:rounded-full tw:bg-[radial-gradient(closest-side,rgb(191_227_214/75%),transparent)]"
        style={{ x: lightX, y: lightY, opacity: light }}
      />
      {children}
    </motion.article>
  )
}

/** Counts up once, when it is seen. Screen readers get the final value only. */
export function NumberTicker({ value, format = String }: { value: number; format?: (value: number) => string }) {
  const reduced = useReducedMotion()
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, ONCE)

  useEffect(() => {
    const element = ref.current
    if (!element || reduced) return
    if (!inView) {
      element.textContent = format(0)
      return
    }
    const count = animate(0, value, {
      type: 'spring',
      stiffness: 45,
      damping: 16,
      restDelta: 0.5,
      onUpdate: (current) => {
        element.textContent = format(Math.min(value, Math.round(current)))
      },
      onComplete: () => {
        element.textContent = format(value)
      },
    })
    return () => count.stop()
  }, [format, inView, reduced, value])

  return (
    <>
      <span className="visually-hidden">{format(value)}</span>
      <span ref={ref} aria-hidden="true" className="tw:tabular-nums">
        {format(value)}
      </span>
    </>
  )
}
