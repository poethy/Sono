import Lenis from 'lenis'
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { prefersReducedMotion } from './introAnimation'

/** The landing's smooth-scroll instance (null with reduced motion or off the landing). */
let lenis: Lenis | null = null

export function useSmoothScroll() {
  useEffect(() => {
    // Touch screens already scroll smoothly; Lenis there only adds work on every frame.
    if (prefersReducedMotion() || window.matchMedia('(pointer: coarse)').matches) return
    lenis = new Lenis({ autoRaf: true, lerp: 0.09 })
    return () => {
      lenis?.destroy()
      lenis = null
    }
  }, [])
}

export function scrollToY(y: number) {
  if (lenis) lenis.scrollTo(y, { duration: 1.4 })
  else window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
}

/** Stops smooth scrolling so a transition can run without the page moving underneath it. */
export function pauseScroll() {
  lenis?.stop()
}

/** Blocks scrolling entirely (the zoomed page would otherwise become scrollable). */
export function lockScroll() {
  document.documentElement.style.overflow = 'hidden'
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
/** 0→1 as `x` goes from `a` to `b`. */
export const range = (x: number, a: number, b: number) => clamp01((x - a) / (b - a))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Calls `onProgress(p)` on every scroll/resize with how far the page has scrolled through `ref`:
 * 0 when its top reaches the top of the viewport, 1 when its bottom reaches the bottom.
 * The callback should write styles directly (no React state) so it stays cheap at 60 fps.
 */
export function useScrollProgress(ref: RefObject<HTMLElement | null>, onProgress: (p: number) => void) {
  const cb = useRef(onProgress)
  cb.current = onProgress

  useLayoutEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const span = r.height - window.innerHeight
      cb.current(span > 0 ? clamp01(-r.top / span) : r.top <= 0 ? 1 : 0)
    }
    const schedule = () => void (frame ||= requestAnimationFrame(update))
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [ref])
}

/** Adds `is-in` to every `.reveal` inside `root` the first time it enters the viewport. */
export function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>('.reveal')
    if (!els?.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add('is-in')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [root])
}
