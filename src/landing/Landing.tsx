import { useLayoutEffect, useRef, useState } from 'react'
import { ChatDemo } from './ChatDemo'
import { EditorMock } from './EditorMock'
import { Phone } from './Phone'

/** Design size of the hero composition; it is scaled as a whole to fit the screen. */
const STAGE_W = 920
const STAGE_H = 640
/** Below this width there is no room for the browser window, so only the phone is shown. */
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

/** Browser window with the editor, and the phone with the live group chat in front of it. */
function HeroComposition() {
  const box = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useLayoutEffect(() => {
    const el = box.current!
    const update = () => {
      const maxH = Math.max(420, window.innerHeight * 0.68)
      setScale(Math.min(el.clientWidth / STAGE_W, maxH / STAGE_H, 1.15))
    }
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
    <div ref={box} className="w-full max-w-[1060px]">
      <div className="relative mx-auto" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
        <div
          className="absolute top-0 left-0 origin-top-left"
          style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})`, visibility: scale ? 'visible' : 'hidden' }}
        >
          <div className="absolute top-[78px] left-0">
            <EditorMock />
          </div>
          <div className="absolute top-0 right-0 h-[640px]">
            <Phone className="h-full">
              <ChatDemo />
            </Phone>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Landing({ onCreate }: { onCreate: () => void }) {
  const wide = useMediaQuery(WIDE_QUERY)

  return (
    <div className="landing relative flex min-h-svh flex-col overflow-hidden bg-[#050607] text-white">
      {/* soft glow behind the composition */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-[80vmin] w-[80vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: 'radial-gradient(circle, #00a88455 0%, #00a88400 70%)' }}
      />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-3">
        <span className="flex items-center gap-2 font-bold tracking-tight">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          Sono
        </span>
        <button onClick={onCreate} className="text-sm font-medium text-white/70 transition hover:text-white">
          Crear sticker →
        </button>
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 px-4 pb-8">
        <p className="text-center text-sm tracking-wide text-white/60 sm:text-base">Stickers con sonido para tus chats</p>
        {wide ? (
          <HeroComposition />
        ) : (
          <Phone>
            <ChatDemo />
          </Phone>
        )}
        <button
          onClick={onCreate}
          className="group inline-flex items-center gap-2 rounded-full bg-white px-8 py-3.5 text-base font-semibold text-black shadow-[0_10px_40px_-10px_rgba(0,168,132,0.8)] transition hover:scale-[1.03] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white active:scale-[0.98]"
        >
          Crea el tuyo
          <span className="transition group-hover:translate-x-0.5">→</span>
        </button>
      </main>

      <footer className="relative z-10 px-4 pb-4 text-center text-[11px] text-white/35">
        Sono no está afiliado a WhatsApp ni a Meta.
      </footer>
    </div>
  )
}
