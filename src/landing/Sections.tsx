import { useRef, type CSSProperties, type ReactNode } from 'react'
import { range, useReveal, useScrollProgress } from './scroll'

/* ---------------- Marquee band ---------------- */

const BAND = ['Stickers con sonido', 'Gratis', 'Sin cuenta', 'Sin instalar nada', 'Todo en tu navegador', 'Listo para WhatsApp']

export function Band() {
  const items = [...BAND, ...BAND]
  return (
    <div className="relative z-10 -mt-[4vw] -mb-[2vw] overflow-hidden py-[3vw]" aria-hidden>
      <div className="-mx-4 -rotate-[2.5deg] bg-volt py-4 text-ink shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)]">
        <div className="marquee-track flex w-max items-center">
          {items.map((t, i) => (
            <span key={i} className="font-display flex items-center text-[clamp(22px,3vw,44px)] font-extrabold tracking-[-0.02em] whitespace-nowrap uppercase" style={{ fontStretch: '80%' }}>
              <span className="px-6">{t}</span>
              <svg viewBox="0 0 24 24" className="h-[0.7em] w-[0.7em]" fill="currentColor">
                <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0z" />
              </svg>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- Statement (words light up as you scroll) ---------------- */

const STATEMENT =
  'Un sticker dice mucho. Uno con sonido lo dice todo: la carcajada, el grito, el «¿qué?» que ningún emoji alcanza a explicar.'
/** Words drawn in the accent style. */
const ACCENT = new Set(['sonido', 'todo:'])

export function Statement() {
  const section = useRef<HTMLElement>(null)
  const words = useRef<(HTMLSpanElement | null)[]>([])
  const list = STATEMENT.split(' ')

  useScrollProgress(section, (p) => {
    const t = range(p, 0.08, 0.8) * list.length
    words.current.forEach((w, i) => {
      if (w) w.style.opacity = String(0.14 + 0.86 * Math.min(1, Math.max(0, t - i)))
    })
  })

  return (
    <section ref={section} className="relative h-[200vh] bg-paper text-ink" aria-label={STATEMENT}>
      <div className="sticky top-0 flex h-svh items-center">
        <div className="mx-auto w-full max-w-[1280px] px-5 md:px-10">
          <div className="mb-8 flex items-center gap-3 font-mono text-[12px] tracking-[0.2em] uppercase opacity-60">
            <span className="h-px w-10 bg-ink" />
            Por qué con sonido
          </div>
          <p
            className="font-display leading-[1.02] font-bold tracking-[-0.035em]"
            style={{ fontSize: 'clamp(34px, 5.6vw, 92px)' }}
            aria-hidden
          >
            {list.map((w, i) => (
              <span key={i}>
                <span
                  ref={(el) => void (words.current[i] = el)}
                  className={ACCENT.has(w) ? 'rounded-[0.18em] bg-volt px-[0.12em]' : ''}
                  style={{ opacity: 0.14 }}
                >
                  {w}
                </span>{' '}
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  )
}

/* ---------------- Features bento ---------------- */

function Card({ className = '', delay = 0, children }: { className?: string; delay?: number; children: ReactNode }) {
  return (
    <div
      className={`reveal relative flex flex-col overflow-hidden rounded-[28px] p-6 md:p-8 ${className}`}
      style={{ ['--delay' as string]: `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  )
}

const WAVE = [40, 70, 55, 90, 65, 100, 50, 80, 60, 95, 45, 75, 58, 85, 42, 68]

export function Features() {
  const root = useRef<HTMLElement>(null)
  useReveal(root)

  return (
    <section ref={root} id="por-que" className="relative bg-paper px-4 pt-10 pb-28 text-ink md:px-8 md:pb-40">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-10 grid gap-6 md:mb-14 md:grid-cols-[1.3fr_1fr] md:items-end">
          <h2 className="reveal font-display leading-[0.9] font-extrabold tracking-[-0.04em]" style={{ fontSize: 'clamp(44px, 7vw, 120px)' }}>
            Hecho para
            <br />
            el grupo.
          </h2>
          <p className="reveal max-w-[28rem] text-[16px] leading-relaxed text-ink/65 md:justify-self-end md:text-[18px]" style={{ ['--delay' as string]: '120ms' } as CSSProperties}>
            Sin apps raras ni marcas de agua. Sono prepara el archivo exacto que WhatsApp necesita para crear stickers con sonido.
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-6 md:gap-4">
          {/* privacy */}
          <Card className="min-h-[420px] bg-ink text-paper md:col-span-4 md:row-span-2 md:min-h-[560px]">
            <div className="font-mono text-[12px] tracking-[0.2em] text-paper/50 uppercase">Privacidad</div>
            <h3 className="font-display mt-3 max-w-[16ch] text-[clamp(30px,3.6vw,56px)] leading-[0.95] font-bold tracking-[-0.03em]">
              Tus videos nunca salen de tu dispositivo.
            </h3>
            <p className="mt-4 max-w-[30rem] text-[15px] leading-relaxed text-paper/60">
              Todo se procesa en tu navegador con ffmpeg. No hay servidor que reciba tus archivos, ni cuenta que los guarde.
            </p>
            <div className="mt-auto flex flex-wrap items-end justify-between gap-6 pt-10">
              <div>
                <div className="font-display text-[clamp(72px,10vw,168px)] leading-[0.8] font-extrabold tracking-[-0.05em] text-volt">0 KB</div>
                <div className="mt-3 font-mono text-[12px] tracking-[0.2em] text-paper/50 uppercase">subidos a internet</div>
              </div>
              <div className="flex items-center gap-2 rounded-full bg-white/[0.07] px-4 py-2.5 text-[13px] text-paper/80 ring-1 ring-white/10">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-volt" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="4" y="10.5" width="16" height="10" rx="2.5" />
                  <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
                </svg>
                Procesado en local
              </div>
            </div>
          </Card>

          {/* 5 seconds */}
          <Card className="min-h-[270px] bg-volt md:col-span-2" delay={80}>
            <div className="font-mono text-[12px] tracking-[0.2em] uppercase opacity-60">Duración</div>
            <div className="font-display mt-auto text-[clamp(84px,9vw,140px)] leading-[0.8] font-extrabold tracking-[-0.05em]">5 s</div>
            <p className="mt-3 text-[15px] leading-snug opacity-75">de sonido por sticker, lo que reproduce WhatsApp.</p>
            <div className="absolute top-6 right-6 flex h-10 items-center gap-[3px]" aria-hidden>
              {WAVE.slice(0, 9).map((h, i) => (
                <span key={i} className="eq-bar w-[4px] rounded-full bg-ink" style={{ height: `${h}%`, ['--d' as string]: `${i * -0.12}s` } as CSSProperties} />
              ))}
            </div>
          </Card>

          {/* sound sources */}
          <Card className="min-h-[270px] bg-white md:col-span-2" delay={160}>
            <div className="font-mono text-[12px] tracking-[0.2em] uppercase opacity-50">Sonido</div>
            <h3 className="font-display mt-3 text-[30px] leading-[0.95] font-bold tracking-[-0.03em]">Cualquier sonido.</h3>
            <div className="mt-auto flex flex-wrap gap-2 pt-6">
              {['Del video', 'Otro audio', 'Tu micrófono', 'Sin sonido', 'Volumen 200%', 'Desvanecer'].map((t, i) => (
                <span key={t} className={`rounded-full px-3.5 py-1.5 text-[13px] ${i === 2 ? 'bg-ink text-paper' : 'bg-paper-2'}`}>
                  {t}
                </span>
              ))}
            </div>
          </Card>

          {/* formats */}
          <Card className="min-h-[240px] bg-paper-2 md:col-span-3" delay={80}>
            <div className="font-mono text-[12px] tracking-[0.2em] uppercase opacity-50">Formato</div>
            <div className="mt-auto flex items-end justify-between gap-4">
              <div className="font-display text-[clamp(52px,6vw,96px)] leading-[0.8] font-extrabold tracking-[-0.05em]">512²</div>
              <div className="flex flex-col items-end gap-2 text-[13px]">
                <span className="rounded-full bg-ink px-3.5 py-1.5 text-paper">MP4 con sonido</span>
                <span className="rounded-full bg-white px-3.5 py-1.5">WebP animado</span>
              </div>
            </div>
            <p className="mt-4 max-w-[26rem] text-[15px] leading-snug opacity-70">
              El video para crear el sticker con sonido en WhatsApp, y un WebP de menos de 500 KB para tus packs.
            </p>
          </Card>

          {/* free */}
          <Card className="min-h-[240px] bg-white md:col-span-3" delay={160}>
            <div className="font-mono text-[12px] tracking-[0.2em] uppercase opacity-50">Precio</div>
            <div className="mt-auto">
              <div className="font-display text-[clamp(52px,6vw,96px)] leading-[0.8] font-extrabold tracking-[-0.05em]">Gratis.</div>
              <p className="mt-4 text-[15px] leading-snug opacity-70">Sin cuenta, sin instalar nada, sin marca de agua. Abre el editor y listo.</p>
            </div>
          </Card>
        </div>
      </div>
    </section>
  )
}
