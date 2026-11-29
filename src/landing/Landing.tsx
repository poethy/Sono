import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { AUTHOR_NAME, AUTHOR_URL, GITHUB_HANDLE, GITHUB_ICON_PATH, GITHUB_PROFILE_URL, REPO_URL } from '../lib/credits'
import { LangToggle, useT } from '../i18n'
import { landingText } from '../i18n/landing'
import { EditorMock } from './EditorMock'
import {
  CROSSFADE_MS,
  EASE_IN_OUT_EXPO,
  EASE_OUT_EXPO,
  FADE_OUT,
  FADE_OUT_MS,
  FADE_STAGGER_MS,
  SCREEN_IN,
  SCREEN_OUT,
  ZOOM_DELAY_MS,
  ZOOM_MS,
  nextFrame,
  prefersReducedMotion,
} from './introAnimation'
import { lockScroll, pauseScroll, scrollToY, useReveal, useSmoothScroll } from './scroll'
import { Band, Features, Statement } from './Sections'
import { CommunityTeaser } from '../community/Teaser'
import { AccountButton } from '../community/ui'
import { communityText } from '../i18n/community'
import { Link } from '../lib/router'
import { Story } from './Story'
import { UploadPagePreview } from './UploadPagePreview'

/** Design size of the editor window in the closing section; it is scaled to fit. */
const WIN_W = 720
const WIN_H = 470
/** Below this width there is no room for the editor window. */
const WIDE_QUERY = '(min-width: 768px)'

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useLayoutEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

interface WindowProps {
  screenRef: RefObject<HTMLDivElement | null>
  illustrationRef: RefObject<HTMLDivElement | null>
  overlayRef: RefObject<HTMLDivElement | null>
  showUploadPage: boolean
}

/** The editor in a browser window, scaled as a whole. "Crea el tuyo" zooms into its screen. */
function EditorWindow({ screenRef, illustrationRef, overlayRef, showUploadPage }: WindowProps) {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useLayoutEffect(() => {
    const el = box.current!
    const update = () => setScale(Math.min(el.clientWidth / WIN_W, (window.innerHeight * 0.58) / WIN_H, 1.3))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    window.addEventListener('resize', update)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [])

  return (
    <div ref={box} className="w-full">
      <div className="relative mx-auto" style={{ width: WIN_W * scale, height: WIN_H * scale }}>
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: WIN_W, height: WIN_H, transform: `scale(${scale})`, visibility: scale ? 'visible' : 'hidden' }}
        >
          <EditorMock
            screenRef={screenRef}
            illustrationRef={illustrationRef}
            overlayRef={overlayRef}
            overlay={showUploadPage ? <UploadPagePreview /> : undefined}
          />
        </div>
      </div>
    </div>
  )
}

function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <path d="M5 12h14m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="currentColor" aria-hidden>
      <path d={GITHUB_ICON_PATH} />
    </svg>
  )
}

function Nav({ onCreate, navRef }: { onCreate: () => void; navRef: (el: HTMLElement | null) => void }) {
  const t = useT(landingText).nav
  const explore = useT(communityText).nav.explore
  const toSteps = () => {
    const el = document.getElementById('como-funciona')
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY + (el.offsetHeight - window.innerHeight) * 0.17)
  }
  const toWhy = () => {
    const el = document.getElementById('por-que')
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY - 40)
  }
  return (
    <header ref={navRef} className="fixed inset-x-0 top-3 z-50 px-3 md:top-4">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between rounded-full bg-paper/95 py-1.5 pr-1.5 pl-4 lg:bg-paper/80 text-ink shadow-[0_8px_30px_-12px_rgba(0,0,0,0.25)] ring-1 ring-ink/10 lg:backdrop-blur-xl">
        <button onClick={() => scrollToY(0)} className="font-display flex items-center gap-2 text-[19px] font-extrabold tracking-[-0.03em]">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          {/* on the narrowest phones the logo alone leaves room for the language switch */}
          <span className="max-[399px]:sr-only">sono</span>
        </button>
        <nav className="hidden items-center gap-7 text-[14px] text-ink/70 md:flex">
          <button onClick={toSteps} className="transition hover:text-ink">
            {t.how}
          </button>
          <button onClick={toWhy} className="transition hover:text-ink">
            {t.why}
          </button>
          <Link to="/explorar" className="transition hover:text-ink">
            {explore}
          </Link>
        </nav>
        <div className="flex items-center gap-1.5 min-[340px]:gap-2">
          <LangToggle light />
          <button
            onClick={onCreate}
            className="group inline-flex items-center gap-2 rounded-full bg-ink px-3.5 py-2.5 text-[14px] font-semibold whitespace-nowrap text-paper transition hover:bg-ink-2 max-[339px]:px-3 max-[339px]:text-[13px] sm:px-4"
          >
            {t.create}
            <Arrow className="h-4 w-4 transition group-hover:translate-x-0.5 max-[419px]:hidden" />
          </button>
          <AccountButton light />
        </div>
      </div>
    </header>
  )
}

export function Landing({ onCreate }: { onCreate: () => void }) {
  useSmoothScroll()
  const wide = useMediaQuery(WIDE_QUERY)
  const root = useRef<HTMLDivElement>(null)
  const closing = useRef<HTMLElement>(null)
  const screen = useRef<HTMLDivElement>(null)
  const illustration = useRef<HTMLDivElement>(null)
  const overlay = useRef<HTMLDivElement>(null)
  const fading = useRef<(HTMLElement | null)[]>([])
  const running = useRef(false)
  const [showUploadPage, setShowUploadPage] = useState(false)
  const t = useT(landingText)

  useReveal(closing)
  // Undo the scroll lock from the transition once the landing is gone.
  useLayoutEffect(() => () => void (document.documentElement.style.overflow = ''), [])

  /**
   * "Crea el tuyo". When the editor window is on screen, its illustration dissolves into the real
   * upload page and the camera zooms in until it fills the viewport. Anywhere else, the page
   * simply fades out.
   */
  const playIntro = async () => {
    if (running.current) return
    running.current = true
    if (prefersReducedMotion()) return onCreate()
    pauseScroll()

    const tv = screen.current
    const r = tv?.getBoundingClientRect()
    // Zoom only when a good part of the window is on screen; the maths works even if it's partly cut off.
    const shown = r ? Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0) : 0
    const inView = wide && r && shown >= r.height * 0.35
    if (!tv || !r || !inView || !root.current) {
      await root.current?.animate(
        [
          { opacity: 1, filter: 'blur(0px)', transform: 'scale(1)' },
          { opacity: 0, filter: 'blur(10px)', transform: 'scale(0.985)' },
        ],
        { duration: 500, easing: EASE_OUT_EXPO, fill: 'forwards' },
      ).finished
      return onCreate()
    }

    // Mount the upload screen (invisible), then let everything around the window glide out.
    setShowUploadPage(true)
    fading.current.forEach((el, i) =>
      el?.animate(FADE_OUT, { duration: FADE_OUT_MS, delay: i * FADE_STAGGER_MS, easing: EASE_OUT_EXPO, fill: 'forwards' }),
    )
    await nextFrame()
    const fadeOpts = { duration: CROSSFADE_MS, easing: EASE_OUT_EXPO, fill: 'forwards' as const }
    illustration.current?.animate(SCREEN_OUT, fadeOpts)
    await overlay.current?.animate(SCREEN_IN, fadeOpts).finished
    await new Promise((res) => setTimeout(res, ZOOM_DELAY_MS))

    // Zoom the whole page (origin at its top-left, which is above the viewport when scrolled)
    // so the window's screen ends up exactly covering the viewport.
    lockScroll()
    const s = tv.getBoundingClientRect()
    const page = root.current.getBoundingClientRect()
    const k = window.innerWidth / s.width
    const tx = -page.left - k * (s.left - page.left)
    const ty = -page.top - k * (s.top - page.top)
    root.current.style.transformOrigin = '0 0'
    await root.current.animate([{ transform: 'none' }, { transform: `translate(${tx}px, ${ty}px) scale(${k})` }], {
      duration: ZOOM_MS,
      easing: EASE_IN_OUT_EXPO,
      fill: 'forwards',
    }).finished
    onCreate()
  }

  return (
    <div ref={root} className="landing grain relative bg-paper text-ink">
      <Nav onCreate={playIntro} navRef={(el) => void (fading.current[5] = el)} />
      <main>
        <Story onCreate={playIntro} />
        <Band />
        <Statement />
        <Features />
        <CommunityTeaser />

        {/* closing call to action */}
        <section ref={closing} className="relative overflow-hidden bg-ink px-4 pt-24 pb-20 text-paper md:pt-32 md:pb-28">
          <div className="mx-auto flex max-w-[1280px] flex-col items-center">
            <div ref={(el) => void (fading.current[0] = el)} className="reveal mb-6 font-mono text-[12px] tracking-[0.2em] text-paper/50 uppercase">
              {t.closing.kicker}
            </div>
            <h2
              ref={(el) => void (fading.current[1] = el)}
              className="reveal font-display text-center leading-[0.84] font-extrabold tracking-[-0.045em]"
              style={{ fontSize: 'clamp(56px, 11vw, 196px)' }}
            >
              {t.closing.titleBefore} <span className="text-volt">{t.closing.titleAccent}</span>
            </h2>
            <p
              ref={(el) => void (fading.current[2] = el)}
              className="reveal mt-6 max-w-[30rem] text-center text-[16px] leading-relaxed text-paper/60"
            >
              {t.closing.text}
            </p>
            <button
              ref={(el) => void (fading.current[3] = el)}
              onClick={playIntro}
              className="reveal group mt-8 inline-flex items-center gap-3 rounded-full bg-volt py-2 pr-2 pl-7 text-[16px] font-semibold text-ink transition hover:scale-[1.03] active:scale-[0.98]"
            >
              {t.closing.cta}
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-volt transition group-hover:rotate-[-45deg]">
                <Arrow className="h-5 w-5" />
              </span>
            </button>
            {wide && (
              <div className="reveal mt-16 w-full" style={{ ['--delay' as string]: '150ms' }}>
                <EditorWindow screenRef={screen} illustrationRef={illustration} overlayRef={overlay} showUploadPage={showUploadPage} />
              </div>
            )}
          </div>
        </section>
      </main>

      <footer ref={(el) => void (fading.current[4] = el)} className="relative overflow-hidden bg-ink px-4 pt-6 text-paper md:px-8">
        {/* credits */}
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 border-t border-white/10 py-10 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-3 font-mono text-[12px] tracking-[0.2em] text-paper/45 uppercase">{t.footer.credit}</div>
            <a
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener"
              className="group font-display inline-flex items-center gap-3 text-[clamp(28px,4vw,48px)] leading-[0.95] font-bold tracking-[-0.03em] transition hover:text-volt"
            >
              {AUTHOR_NAME}
              <Arrow className="h-[0.6em] w-[0.6em] -rotate-45 transition group-hover:rotate-0" />
            </a>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-2.5 rounded-full bg-volt py-2.5 pr-5 pl-4 text-[14px] font-semibold text-ink transition hover:brightness-95"
            >
              <GitHubIcon />
              {t.footer.repo}
            </a>
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-2.5 rounded-full py-2.5 pr-5 pl-4 text-[14px] font-medium text-paper ring-1 ring-white/20 transition hover:bg-white/10"
            >
              <GitHubIcon />@{GITHUB_HANDLE}
            </a>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1280px] flex-col gap-3 border-t border-white/10 pt-6 text-[13px] text-paper/45 md:flex-row md:justify-between">
          <span>
            {t.footer.disclaimer}{' '}
            <Link to="/privacidad" className="underline-offset-2 hover:text-paper hover:underline">
              {t.footer.privacy}
            </Link>
          </span>
          <span>{t.footer.madeIn(new Date().getFullYear())}</span>
        </div>
        <div
          className="font-display pointer-events-none mt-6 -mb-[0.13em] text-center leading-[0.8] font-extrabold tracking-[-0.06em] text-paper select-none"
          style={{ fontSize: '31vw' }}
          aria-hidden
        >
          sono<span className="text-volt">.</span>
        </div>
      </footer>
    </div>
  )
}
