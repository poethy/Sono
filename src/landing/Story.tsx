import { useRef, useState, type CSSProperties } from 'react'
import { ChatDemo } from './ChatDemo'
import { Phone } from './Phone'
import { lerp, range, scrollToY, useScrollProgress } from './scroll'
import { SoundScreen, TrimScreen, UploadScreen } from './StepScreens'
import { STICKERS } from './stickers'

/**
 * The hero and "Cómo funciona" as one pinned scene, scrubbed by scroll:
 * the headline sits on warm paper with the phone peeking from below; as you scroll the phone
 * rises to the centre, the page turns to ink and four steps play around the phone.
 */

/** Share of the scroll used by the intro (hero → phone centred). */
const INTRO_END = 0.14
const STEP_LEN = (1 - INTRO_END) / 4
/** Top of the phone on phones and tablets, just under the step title (px). */
const MOBILE_PHONE_TOP = 140
/** Blur filters are costly to repaint on phones, so they're only used with a mouse. */
const fancy = () => window.matchMedia('(pointer: fine)').matches

const STEPS = [
  { tab: 'Sube', left: 'Sube', right: ['tu', 'video'], text: 'Un video con audio, o una imagen a la que luego le pones sonido.' },
  { tab: 'Recorta', left: 'Recorta', right: ['el', 'momento'], text: 'Encuádralo en cuadrado y quédate con hasta 5 segundos.' },
  { tab: 'Suena', left: 'Ponle', right: ['tu', 'sonido'], text: 'El audio original, otro archivo o tu voz con el micrófono. Súbele el volumen o desvanécelo.' },
  { tab: 'Envía', left: 'Mándalo', right: ['al', 'chat'], text: 'Descarga el video y conviértelo en sticker desde WhatsApp. Que suene en el grupo.' },
]

/** Stickers floating around the headline; `dx`/`dy` is where they fly off to when you scroll. */
const FLOATERS = [
  { id: 'hola', pos: 'left-[6%] bottom-[18svh] lg:bottom-auto lg:left-[3%] lg:top-[19%]', rot: -9, size: 'w-[84px] sm:w-[110px] lg:w-[8vw] lg:max-w-[150px]', dx: -1, dy: -0.4, d: '0s', mobile: true },
  { id: 'cansao', pos: 'left-[11%] top-[60%]', rot: 7, size: 'w-[7.5vw] min-w-[70px] max-w-[124px]', dx: -1, dy: 0.5, d: '-2s', mobile: false },
  { id: 'feliz', pos: 'right-[7%] bottom-[19svh] lg:bottom-auto lg:right-[4%] lg:top-[16%]', rot: 8, size: 'w-[80px] sm:w-[104px] lg:w-[7.5vw] lg:max-w-[140px]', dx: 1, dy: -0.5, d: '-1s', mobile: true },
  { id: 'todoBien', pos: 'right-[12%] top-[58%]', rot: -6, size: 'w-[8vw] min-w-[76px] max-w-[132px]', dx: 1, dy: 0.4, d: '-3s', mobile: false },
  { id: 'confundido', pos: 'right-[22%] top-[72%]', rot: 12, size: 'w-[5.5vw] min-w-[56px] max-w-[96px]', dx: 0.6, dy: 1, d: '-4s', mobile: false },
]

/** Bars of the full-width waveform shown behind the phone in the "sound" step. */
const BARS = Array.from({ length: 96 }, (_, i) => {
  const x = i / 95
  const envelope = 0.25 + 0.75 * Math.sin(Math.PI * x) ** 0.6
  const jitter = 0.45 + 0.55 * Math.abs(Math.sin(i * 12.9898) * 0.5 + Math.sin(i * 3.1) * 0.5)
  return Math.max(0.08, envelope * jitter)
})

function EqPill() {
  return (
    <span
      className="inline-flex h-[0.7em] w-[1.45em] shrink-0 translate-y-[0.04em] items-center justify-center gap-[0.06em] rounded-full bg-volt align-middle"
      aria-hidden
    >
      {[0.55, 1, 0.7, 0.9, 0.45].map((h, i) => (
        <span
          key={i}
          className="eq-bar h-[0.42em] w-[0.065em] rounded-full bg-ink"
          style={{ ['--h' as string]: h, ['--d' as string]: `${i * -0.18}s` } as CSSProperties}
        />
      ))}
    </span>
  )
}

function FloatingSticker({ id, className, rot, d }: { id: string; className: string; rot: number; d: string }) {
  const s = STICKERS[id]
  return (
    <div className={`float-sticker ${className}`} style={{ ['--d' as string]: d } as CSSProperties}>
      <div className="sticker-art relative" style={{ transform: `rotate(${rot}deg)` }}>
        <img
          src={s.src}
          alt=""
          draggable={false}
          className="aspect-square w-full rounded-[22%] object-cover shadow-[0_18px_40px_-12px_rgba(40,30,10,0.45)] ring-[5px] ring-white"
        />
        <span className="absolute -top-2.5 -right-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-ink text-volt shadow-lg">
          <span className="sound-ring absolute inset-0 rounded-full border-2 border-ink" />
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-label="Sticker con sonido">
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <path d="M16 8.5c1.3 1 2 2.2 2 3.5s-.7 2.5-2 3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
        </span>
      </div>
    </div>
  )
}

export function Story({ onCreate }: { onCreate: () => void }) {
  const section = useRef<HTMLElement>(null)
  const ink = useRef<HTMLDivElement>(null)
  const hero = useRef<HTMLDivElement>(null)
  const phone = useRef<HTMLDivElement>(null)
  const floaters = useRef<(HTMLDivElement | null)[]>([])
  const [step, setStep] = useState(-1)
  const stepRef = useRef(-1)

  useScrollProgress(section, (p) => {
    const vh = window.innerHeight
    const desktop = window.innerWidth >= 1024
    const t = range(p, 0, INTRO_END)
    const e = 1 - (1 - t) ** 3

    if (ink.current) ink.current.style.opacity = String(range(p, INTRO_END * 0.45, INTRO_END * 0.95))
    if (hero.current) {
      hero.current.style.transform = `translate3d(0, ${-e * vh * 0.18}px, 0) scale(${lerp(1, 0.94, e)})`
      hero.current.style.opacity = String(1 - range(t, 0.15, 0.7))
      if (fancy()) hero.current.style.filter = `blur(${range(t, 0.15, 0.7) * 10}px)`
      hero.current.style.visibility = t >= 0.99 ? 'hidden' : 'visible'
      // Once it starts fading, let clicks through to the step tabs underneath.
      hero.current.style.pointerEvents = t > 0.3 ? 'none' : ''
    }
    const ph = phone.current
    if (ph) {
      const r = ph.offsetHeight
      const centredTop = desktop ? (vh - r) / 2 : MOBILE_PHONE_TOP
      const start = vh * 0.84 - centredTop
      ph.style.transform = `translate3d(0, ${lerp(start, 0, e)}px, 0) scale(${lerp(0.92, 1, e)})`
    }
    floaters.current.forEach((el, i) => {
      if (!el) return
      const f = FLOATERS[i]
      const k = e * Math.max(window.innerWidth, vh) * 0.45
      el.style.transform = `translate3d(${f.dx * k}px, ${f.dy * k}px, 0) rotate(${f.dx * e * 25}deg)`
      el.style.opacity = String(1 - range(t, 0.3, 0.85))
    })

    const next = p < INTRO_END ? -1 : Math.min(3, Math.floor((p - INTRO_END) / STEP_LEN))
    if (next !== stepRef.current) {
      stepRef.current = next
      setStep(next)
    }
  })

  /** Scroll so that step `i` is showing (or the hero for -1). */
  const goTo = (i: number) => {
    const el = section.current
    if (!el) return
    const top = el.getBoundingClientRect().top + window.scrollY
    const span = el.offsetHeight - window.innerHeight
    scrollToY(top + span * (i < 0 ? 0 : INTRO_END + STEP_LEN * (i + 0.15)))
  }

  const sound = step === 2
  const screen = step === -1 || step === 3 ? 'chat' : step
  const fg = sound ? 'text-ink' : 'text-paper'

  return (
    <section ref={section} id="como-funciona" className="relative h-[560vh]" aria-label="Cómo funciona">
      <div className="sticky top-0 h-svh overflow-hidden bg-paper">
        {/* backgrounds: paper → ink (scrubbed), volt during the sound step (eased) */}
        <div ref={ink} className="absolute inset-0 bg-ink opacity-0" />
        <div className={`absolute inset-0 bg-volt transition-opacity duration-700 ${sound ? 'opacity-100' : 'opacity-0'}`} />

        {/* guide lines from the corners to the phone, like a spotlight */}
        <svg
          className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${step >= 0 ? 'opacity-100' : 'opacity-0'}`}
          preserveAspectRatio="none"
          viewBox="0 0 100 100"
          aria-hidden
        >
          {[
            [0, 0, 44, 30],
            [100, 0, 56, 30],
            [0, 100, 44, 70],
            [100, 100, 56, 70],
          ].map(([x1, y1, x2, y2], i) => (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={sound ? '#0d0d0b' : '#f1ece2'}
              strokeOpacity={sound ? 0.25 : 0.12}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>

        {/* full-width waveform behind the phone */}
        <div
          className={`absolute inset-x-0 bottom-[18svh] flex h-[18svh] lg:bottom-[4svh] lg:h-[24svh] items-center gap-[0.35vw] px-[2vw] transition-opacity duration-700 ${
            sound ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden
        >
          {BARS.map((h, i) => (
            <span
              key={i}
              className={`flex-1 rounded-full bg-ink ${sound ? 'eq-bar' : ''}`}
              style={{ height: `${h * 100}%`, ['--h' as string]: 1, ['--d' as string]: `${-(i % 11) * 0.11}s` } as CSSProperties}
            />
          ))}
        </div>

        {/* hero */}
        <div ref={hero} className="absolute inset-0 flex flex-col items-center px-4 pt-[max(104px,15svh)] text-ink will-change-transform">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white/50 py-1.5 pr-3.5 pl-2 font-mono text-[11px] tracking-[0.12em] uppercase">
            <span className="h-2 w-2 rounded-full bg-wa shadow-[0_0_0_3px_rgba(37,211,102,0.25)]" />
            Nuevo en WhatsApp
          </div>
          <h1
            className="font-display text-center leading-[0.84] font-extrabold tracking-[-0.045em]"
            style={{ fontSize: 'clamp(34px, min(13vw, 18.5svh), 188px)' }}
          >
            <span className="block">Stickers</span>
            <span className="flex items-center justify-center gap-[0.14em]">
              que <EqPill /> suenan.
            </span>
          </h1>
          <p className="mt-6 max-w-[34rem] text-center text-[15px] leading-relaxed text-ink/65 sm:text-[17px]">
            Convierte cualquier video en un sticker con sonido para WhatsApp. Gratis, sin cuenta y sin que tus archivos salgan de tu
            dispositivo.
          </p>
          <div className="mt-7 flex items-center gap-5">
            <button
              onClick={onCreate}
              className="group inline-flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-6 text-[15px] font-semibold text-paper transition hover:scale-[1.03] active:scale-[0.98]"
            >
              Crea el tuyo
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-volt text-ink transition group-hover:rotate-[-45deg]">→</span>
            </button>
            <button onClick={() => goTo(0)} className="text-[15px] font-medium text-ink/70 underline-offset-4 hover:text-ink hover:underline">
              Cómo funciona ↓
            </button>
          </div>
        </div>

        {FLOATERS.map((f, i) => (
          <div
            key={f.id}
            ref={(el) => void (floaters.current[i] = el)}
            className={`absolute ${f.pos} ${f.size} ${f.mobile ? 'max-[359px]:hidden' : 'hidden lg:block'} will-change-transform`}
          >
            <FloatingSticker id={f.id} className="w-full" rot={f.rot} d={f.d} />
          </div>
        ))}

        {/* step words */}
        {STEPS.map((s, i) => {
          const state = i === step ? 'on' : i > step ? 'before' : 'after'
          return (
            <div key={s.tab} className={`pointer-events-none absolute inset-0 ${fg} transition-colors duration-700`} aria-hidden={i !== step}>
              {/* desktop: left and right of the phone */}
              <div
                className="step-word absolute top-1/2 hidden -translate-y-1/2 text-right lg:block"
                data-state={state}
                style={{ right: 'calc(50% + 18svh + 3.5vw)' }}
              >
                <div className="mb-4 font-mono text-[12px] tracking-[0.2em] uppercase opacity-60">
                  0{i + 1} / 04
                </div>
                <div className="font-display leading-[0.85] font-extrabold tracking-[-0.03em] uppercase" style={{ fontSize: 'clamp(48px, 7vw, 132px)', fontStretch: '78%' }}>
                  {s.left}
                </div>
                <p className="mt-5 ml-auto max-w-[19rem] text-[15px] leading-relaxed opacity-70">{s.text}</p>
              </div>
              <div
                className="step-word absolute top-1/2 hidden -translate-y-1/2 lg:block"
                data-state={state}
                style={{ left: 'calc(50% + 18svh + 3.5vw)', transitionDelay: i === step ? '80ms' : '0ms' }}
              >
                <div className="font-display leading-[0.85] font-extrabold tracking-[-0.03em] uppercase" style={{ fontSize: 'clamp(48px, 7vw, 132px)', fontStretch: '78%' }}>
                  {s.right[0]}
                  <br />
                  {s.right[1]}
                </div>
              </div>
              {/* mobile: above the phone, text below */}
              <div className="step-word absolute inset-x-0 top-[74px] px-4 text-center lg:hidden" data-state={state}>
                <div className="mb-2 font-mono text-[11px] tracking-[0.2em] uppercase opacity-60">0{i + 1} / 04</div>
                <div className="font-display leading-[0.85] font-extrabold tracking-[-0.03em] whitespace-nowrap uppercase" style={{ fontStretch: '78%', fontSize: 'min(9.6vw, 6svh, 46px)' }}>
                  {s.left} {s.right.join(' ')}
                </div>
              </div>
              <p className="step-word absolute inset-x-0 bottom-[max(12px,2svh)] mx-auto max-w-[22rem] px-6 text-center text-[13px] leading-snug opacity-75 lg:hidden" data-state={state}>
                {s.text}
              </p>
            </div>
          )
        })}

        {/* the phone */}
        {/* decorative: its untransformed box would otherwise sit over the hero buttons and eat their clicks */}
        <div className="pointer-events-none absolute top-[140px] left-1/2 -translate-x-1/2 lg:top-1/2 lg:-translate-y-1/2">
          <div ref={phone} className="will-change-transform">
            {/* phones: fill the space between the title (140px) and the caption (~60px), capped by the width */}
            <Phone className="h-[min(calc(100svh_-_205px),calc((100vw_-_40px)_*_2.14))] lg:h-[min(76svh,800px)]">
              <div className="relative h-full">
                {(['chat', 0, 1, 2] as const).map((k) => (
                  <div key={k} className="phone-screen absolute inset-0" data-on={screen === k} aria-hidden={screen !== k}>
                    {k === 'chat' ? <ChatDemo /> : k === 0 ? <UploadScreen /> : k === 1 ? <TrimScreen /> : <SoundScreen />}
                  </div>
                ))}
              </div>
            </Phone>
          </div>
        </div>

        {/* step tabs */}
        <nav
          className={`absolute bottom-6 left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-full bg-ink-2/90 p-1.5 text-[13px] ring-1 ring-white/10 transition-all duration-500 lg:flex ${
            step >= 0 ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
          }`}
          aria-label="Pasos"
        >
          {STEPS.map((s, i) => (
            <button
              key={s.tab}
              onClick={() => goTo(i)}
              className={`rounded-full px-4 py-2 font-medium transition ${i === step ? 'bg-paper text-ink' : 'text-paper/55 hover:text-paper'}`}
            >
              {s.tab}
            </button>
          ))}
          <button onClick={onCreate} className="ml-1 rounded-full bg-volt px-4 py-2 font-semibold text-ink transition hover:brightness-95">
            Crear sticker
          </button>
        </nav>
      </div>
    </section>
  )
}
