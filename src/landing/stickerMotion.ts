import type { DemoSticker } from './stickers'

/**
 * Animations for the emoji placeholder stickers, driven by one requestAnimationFrame loop
 * that sets each sticker's transform.
 */
type Kind = DemoSticker['animation']

const TAU = Math.PI * 2
const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2)

export interface Motion {
  tx: number
  ty: number
  /** degrees */
  rot: number
  sx: number
  sy: number
}

const still: Motion = { tx: 0, ty: 0, rot: 0, sx: 1, sy: 1 }

/** Pose of a placeholder sticker at time t (seconds). */
export function motionFor(kind: Kind, t: number): Motion {
  switch (kind) {
    case 'shake': {
      const s = Math.sin((TAU * t) / 0.45)
      const k = 1 + Math.abs(s) * 0.05
      return { ...still, rot: s * 11, sx: k, sy: k }
    }
    case 'bounce': {
      const p = t % 1
      const up = p < 0.55 ? Math.sin((Math.PI * p) / 0.55) : 0
      const squash = p >= 0.55 && p < 0.75 ? Math.sin((Math.PI * (p - 0.55)) / 0.2) * 0.08 : 0
      return { ...still, ty: -16 * up, sx: 1 + squash, sy: 1 - squash }
    }
    case 'spin': {
      const p = (t % 1.6) / 1.6
      const r = easeInOut(Math.min(1, Math.max(0, (p - 0.15) / 0.7)))
      const k = 1 + Math.sin(Math.PI * r) * 0.1
      return { ...still, rot: r * 360, sx: k, sy: k }
    }
    case 'pulse': {
      const k = 0.5 - 0.5 * Math.cos((TAU * t) / 0.8)
      return { ...still, rot: -4 * k, sx: 1 + k * 0.15, sy: 1 + k * 0.15 }
    }
    case 'wobble': {
      const s = Math.sin((TAU * t) / 1.2)
      return { ...still, tx: 4 * s, rot: 8 * s }
    }
    case 'float': {
      const s = Math.sin((TAU * t) / 2)
      return { ...still, tx: 6 * s, ty: -3 * Math.abs(s) }
    }
  }
}

function transformFor(kind: Kind, t: number): string {
  const m = motionFor(kind, t)
  return `translate(${m.tx}px, ${m.ty}px) rotate(${m.rot}deg) scale(${m.sx}, ${m.sy})`
}

const elements = new Map<HTMLElement, Kind>()
let raf = 0
const reduceMotion =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function tick(now: number) {
  const t = now / 1000
  for (const [el, kind] of elements) el.style.transform = transformFor(kind, t)
  raf = elements.size ? requestAnimationFrame(tick) : 0
}

/** Starts animating `el`; returns a function that stops it. */
export function animateSticker(el: HTMLElement, kind: Kind): () => void {
  if (reduceMotion) return () => undefined
  elements.set(el, kind)
  if (!raf) raf = requestAnimationFrame(tick)
  return () => {
    elements.delete(el)
  }
}
