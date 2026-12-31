import { useInView } from 'motion/react'
import { useEffect, useRef, type RefObject } from 'react'
import type { CardType } from '../api/types'

const COLOURS: Record<CardType, string> = { PLATINUM: '#e3eaec', GOLD: '#f0cf7c', VISA: '#8db8ff' }

interface Grain {
  x: number
  y: number
  speedX: number
  speedY: number
  size: number
  /** Seconds left. Fades out at the end. */
  life: number
  colour: string
  /** Its place on the card, 0 to 1. Only while the card is being formed. */
  home?: { across: number; down: number }
}

const between = (low: number, high: number) => low + Math.random() * (high - low)

/** Metal dust. It gathers into the first card, then keeps coming off the edge of the front card.
    Choosing another card sends out a burst in that card's colour. */
export function CardDust({
  cardRef,
  cardType,
  paused,
}: {
  cardRef: RefObject<HTMLDivElement | null>
  cardType: CardType
  paused: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const grains = useRef<Grain[]>([])
  const shownType = useRef<CardType>(undefined)
  const inView = useInView(canvasRef)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || !inView || paused) return
    const pen = canvas.getContext('2d')
    if (!pen) return
    const { width, height } = canvas.getBoundingClientRect()
    const scale = Math.min(devicePixelRatio, 2)
    canvas.width = width * scale
    canvas.height = height * scale
    pen.scale(scale, scale)
    const colour = COLOURS[cardType]

    /** The front card, measured from the corner of the canvas. */
    function cardBox() {
      const card = cardRef.current?.getBoundingClientRect()
      const stage = canvas!.getBoundingClientRect()
      return card && { x: card.x - stage.x, y: card.y - stage.y, width: card.width, height: card.height }
    }

    function addFromEdge(count: number, push: number) {
      const box = cardBox()
      if (!box) return
      for (let i = 0; i < count; i++) {
        const along = Math.random()
        const right = Math.random() < 0.6
        grains.current.push({
          x: box.x + box.width * (right ? between(0.94, 1) : along),
          y: box.y + box.height * (right ? along : between(0.02, 0.08)),
          speedX: between(6, 34) * push,
          speedY: between(-30, 4) * push,
          size: between(0.8, 2.4),
          life: between(1.5, 4),
          colour,
        })
      }
    }

    if (!shownType.current) {
      // Spread over the whole screen, each with a place on the card to fly to.
      const count = width < 700 ? 450 : 1200
      grains.current = Array.from({ length: count }, () => ({
        x: between(0, width),
        y: between(0, height),
        speedX: 0,
        speedY: 0,
        size: between(0.8, 2.4),
        life: between(2, 4),
        colour,
        home: { across: Math.random(), down: Math.random() },
      }))
    } else if (shownType.current !== cardType) {
      addFromEdge(260, 4)
    }
    shownType.current = cardType

    let frame = 0
    let last = performance.now()
    function draw(now: number) {
      // Limits the step, so returning to a background tab does not throw the grains about.
      const seconds = Math.min((now - last) / 1000, 0.05)
      last = now
      const box = cardBox()
      pen!.clearRect(0, 0, width, height)
      if (Math.random() < seconds * 60) addFromEdge(2, 1)
      grains.current = grains.current.filter((grain) => (grain.life -= seconds) > 0)
      for (const grain of grains.current) {
        if (grain.home && box) {
          // A spring to its place. It lets go just before the grain fades.
          grain.speedX += (box.x + grain.home.across * box.width - grain.x) * 26 * seconds
          grain.speedY += (box.y + grain.home.down * box.height - grain.y) * 26 * seconds
          grain.speedX *= 1 - 7 * seconds
          grain.speedY *= 1 - 7 * seconds
          if (grain.life < 1) {
            grain.home = undefined
            grain.speedX = between(-20, 60)
            grain.speedY = between(-50, 10)
          }
        } else {
          grain.speedX *= 1 - 0.6 * seconds
          grain.speedY *= 1 - 0.6 * seconds
        }
        grain.x += grain.speedX * seconds
        grain.y += grain.speedY * seconds
        pen!.globalAlpha = Math.min(1, grain.life) * 0.85
        pen!.fillStyle = grain.colour
        pen!.fillRect(grain.x, grain.y, grain.size, grain.size)
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [cardRef, cardType, inView, paused])

  return <canvas ref={canvasRef} className="hero-dust" aria-hidden="true" />
}
