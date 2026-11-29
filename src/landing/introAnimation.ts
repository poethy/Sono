/**
 * Keyframes for the "Crea el tuyo" transition, in a smooth editorial style:
 * elements glide out with blur, the window's screen dissolves into the editor, then the camera
 * zooms into the window. Steps overlap slightly so it reads as one continuous motion.
 */

/** Soft, decelerating curves. */
export const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)'
export const EASE_IN_OUT_QUINT = 'cubic-bezier(0.83, 0, 0.17, 1)'
export const EASE_IN_OUT_EXPO = 'cubic-bezier(0.87, 0, 0.13, 1)'

/** The phone glides down and away, losing focus. */
export const PHONE_EXIT: Keyframe[] = [
  { transform: 'translate3d(0, 0, 0) scale(1)', filter: 'blur(0px)', opacity: 1 },
  { transform: 'translate3d(28px, 90px, 0) scale(0.9)', filter: 'blur(10px)', opacity: 0 },
]
export const PHONE_EXIT_MS = 900

/** Texts and buttons leave with a little lift and blur, one after another. */
export const FADE_OUT: Keyframe[] = [
  { transform: 'translateY(0)', filter: 'blur(0px)', opacity: 1 },
  { transform: 'translateY(-10px)', filter: 'blur(6px)', opacity: 0 },
]
export const FADE_OUT_MS = 550
export const FADE_STAGGER_MS = 70

/** The editor illustration dissolves… */
export const SCREEN_OUT: Keyframe[] = [
  { filter: 'blur(0px)', opacity: 1, transform: 'scale(1)' },
  { filter: 'blur(12px)', opacity: 0, transform: 'scale(0.98)' },
]
/** …while the real upload screen comes into focus. */
export const SCREEN_IN: Keyframe[] = [
  { filter: 'blur(14px)', opacity: 0, transform: 'scale(1.04)' },
  { filter: 'blur(0px)', opacity: 1, transform: 'scale(1)' },
]
export const CROSSFADE_MS = 800
/** The crossfade starts while the phone is still leaving. */
export const CROSSFADE_DELAY_MS = 450

export const ZOOM_MS = 1000
export const ZOOM_DELAY_MS = 200

export const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
