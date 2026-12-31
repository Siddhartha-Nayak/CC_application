import type { Transition, Variants } from 'motion/react'

/** Follows the pointer closely. */
export const FOLLOW = { stiffness: 220, damping: 22 }

/** Brings something into place. */
export const SETTLE: Transition = { type: 'spring', stiffness: 130, damping: 20 }

export const ONCE = { once: true, amount: 0.3 } as const

export const STAGGER: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.09 } },
}

export const RISE: Variants = {
  hidden: { opacity: 0, y: 28 },
  shown: { opacity: 1, y: 0, transition: SETTLE },
}
