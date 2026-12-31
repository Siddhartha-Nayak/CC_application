import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { useRef, type ReactNode } from 'react'
import { BlankCard, IssuedCard } from '../components/BankCard'

interface Step {
  title: string
  text: string
  /** Shown beside the step when nothing moves. */
  still: ReactNode
}

const NAME = 'Asha Verma'

function SampleCard() {
  return <IssuedCard cardType="PLATINUM" number="•••• •••• •••• 0002" name={NAME} />
}

function SampleScore() {
  return (
    <div className="tw:w-60 tw:rounded-2xl tw:bg-white tw:p-6 tw:shadow-xl">
      <div className="tw:text-soft">Example credit score</div>
      <div className="tw:text-7xl tw:font-bold tw:tracking-tight tw:tabular-nums">500</div>
      <div className="tw:mt-2 tw:font-semibold tw:text-moss">Qualifies for Platinum</div>
    </div>
  )
}

const STEPS: Step[] = [
  {
    title: 'Apply',
    text: 'One form in three parts: your details, your employment and your identity document. You can go back without losing anything.',
    still: <BlankCard name={NAME} />,
  },
  {
    title: 'Get your score',
    text: 'You see your credit score and what it led to: a card, a request for more documents, or a no.',
    still: <SampleScore />,
  },
  {
    title: 'Receive your card',
    text: 'If you are approved, your card number, limit and first-time PIN are shown at once. Then you choose your own PIN.',
    still: <SampleCard />,
  },
]

const HEADING = 'From form to card in three steps'

export function ScrollStory() {
  return useReducedMotion() ? <StillStory /> : <MovingStory />
}

/** The same three steps without any movement. */
function StillStory() {
  return (
    <section className="page-width tw:py-20">
      <h2 className="tw:mb-10 tw:text-4xl tw:font-bold">{HEADING}</h2>
      <ol className="tw:m-0 tw:grid tw:list-none tw:gap-14 tw:p-0">
        {STEPS.map(({ title, text, still }) => (
          <li key={title} className="tw:grid tw:items-center tw:gap-6 tw:lg:grid-cols-2">
            <div>
              <h3 className="tw:text-2xl tw:font-semibold">{title}</h3>
              <p className="tw:m-0 tw:text-lg">{text}</p>
            </div>
            <div className="tw:max-w-sm" aria-hidden="true">
              {still}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function MovingStory() {
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, restDelta: 0.0005 })

  return (
    <section ref={ref} className="tw:relative tw:h-[340svh]">
      <div className="tw:sticky tw:top-0 tw:flex tw:h-svh tw:flex-col tw:justify-center tw:overflow-clip">
        <div className="page-width">
          <h2 className="tw:mb-6 tw:text-3xl tw:font-bold tw:lg:mb-12 tw:lg:text-5xl">{HEADING}</h2>
          <div className="tw:grid tw:gap-6 tw:lg:grid-cols-2 tw:lg:items-center tw:lg:gap-16">
            <ol className="tw:relative tw:m-0 tw:min-h-44 tw:list-none tw:p-0 tw:lg:min-h-56">
              {STEPS.map((step, index) => (
                <StepText key={step.title} step={step} index={index} progress={progress} />
              ))}
            </ol>
            <StoryCard progress={progress} />
          </div>
          <div
            className="tw:mt-6 tw:h-1.5 tw:overflow-clip tw:rounded-full tw:bg-[#cfd8d4] tw:lg:mt-12"
            aria-hidden="true"
          >
            <motion.div className="tw:h-full tw:origin-left tw:bg-moss" style={{ scaleX: progress }} />
          </div>
        </div>
      </div>
    </section>
  )
}

interface PartProps {
  step: Step
  index: number
  progress: MotionValue<number>
}

/** Steps hold still in the middle of their third and change over around its edges. */
function useStepProgress(index: number, progress: MotionValue<number>) {
  const start = index / STEPS.length
  const end = (index + 1) / STEPS.length
  const fade = 0.04
  const first = index === 0
  const last = index === STEPS.length - 1
  // -1 before the step, 0 while it is shown, 1 after it.
  return useTransform(
    progress,
    [start - fade, start + fade, end - fade, end + fade],
    [first ? 0 : -1, 0, 0, last ? 0 : 1],
  )
}

function StepText({ step, index, progress }: PartProps) {
  const position = useStepProgress(index, progress)
  const opacity = useTransform(position, [-0.55, 0, 0.55], [0, 1, 0])
  const y = useTransform(position, [-1, 0, 1], [48, 0, -48])
  return (
    <motion.li className="tw:absolute tw:inset-x-0 tw:top-0" style={{ opacity, y }}>
      <h3 className="tw:text-2xl tw:font-semibold tw:lg:text-3xl">{step.title}</h3>
      <p className="tw:m-0 tw:max-w-md tw:text-lg">{step.text}</p>
    </motion.li>
  )
}

/** One card through all three steps: blank, then behind the score, then turned over and issued. */
function StoryCard({ progress }: { progress: MotionValue<number> }) {
  const turn = useTransform(progress, [0.6, 0.78], [-180, 0])
  const tilt = useTransform(progress, [0, 0.3, 0.6, 0.78], [-6, 4, 4, 0])
  const scale = useTransform(progress, [0.26, 0.4, 0.6, 0.78], [1, 0.88, 0.88, 1])
  const scoreY = useTransform(progress, [0.26, 0.4, 0.6, 0.7], [180, 0, 0, -140])
  const scoreOpacity = useTransform(progress, [0.28, 0.38, 0.62, 0.7], [0, 1, 1, 0])
  return (
    <div
      className="tw:relative tw:mx-auto tw:w-full tw:max-w-68 tw:sm:max-w-sm tw:lg:max-w-md"
      style={{ perspective: 1200 }}
      aria-hidden="true"
    >
      <motion.div style={{ rotateY: turn, rotateZ: tilt, scale, transformStyle: 'preserve-3d' }}>
        <div className="tw:backface-hidden">
          <SampleCard />
        </div>
        <div className="tw:absolute tw:inset-0 tw:rotate-y-180 tw:backface-hidden">
          <BlankCard name={NAME} />
        </div>
      </motion.div>
      <motion.div
        className="tw:absolute tw:right-0 tw:-bottom-6 tw:max-sm:scale-90"
        style={{ y: scoreY, opacity: scoreOpacity }}
      >
        <SampleScore />
      </motion.div>
    </div>
  )
}
