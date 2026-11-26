import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Logical screen width the content is designed for; it is scaled to fit. */
export const SCREEN_WIDTH = 390

/** Everything drawn on the phone's display: status bar, camera pill, the app, home indicator. */
export function ScreenContent({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b141a]">
      {/* status bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex h-11 items-center justify-between px-7 text-[14px] font-semibold text-white">
        <span>9:41</span>
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 18 12" className="h-3 w-[18px]" fill="currentColor" aria-hidden>
            <rect x="0" y="8" width="3" height="4" rx="1" />
            <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
            <rect x="10" y="3" width="3" height="9" rx="1" />
            <rect x="15" y="0" width="3" height="12" rx="1" />
          </svg>
          <svg viewBox="0 0 16 12" className="h-3 w-4" fill="currentColor" aria-hidden>
            <path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.3 1.3a4.7 4.7 0 0 0-6.6 0zM1 4.4a9.9 9.9 0 0 1 14 0l-1.3 1.3a8.1 8.1 0 0 0-11.4 0z" />
          </svg>
          <svg viewBox="0 0 26 12" className="h-3 w-[26px]" fill="none" aria-hidden>
            <rect x="0.5" y="0.5" width="22" height="11" rx="3.5" stroke="currentColor" opacity="0.4" />
            <rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor" />
            <path d="M24 4v4c.8-.3 1.3-1.1 1.3-2S24.8 4.3 24 4z" fill="currentColor" opacity="0.4" />
          </svg>
        </span>
      </div>
      {/* camera pill */}
      <div className="absolute top-[11px] left-1/2 z-30 h-[34px] w-[122px] -translate-x-1/2 rounded-full bg-black" />
      {children}
      {/* home indicator */}
      <div className="pointer-events-none absolute bottom-2 left-1/2 z-20 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-white/80" />
    </div>
  )
}

/**
 * Phone frame drawn in CSS, front-facing. The screen content is laid out at SCREEN_WIDTH
 * and scaled to fit, so it always looks like a real phone screen.
 */
export function Phone({
  children,
  className = 'mx-auto h-[min(68svh,720px)] min-h-[420px]',
}: {
  children: ReactNode
  /** Size and placement; the frame keeps a 9:19.3 aspect ratio. */
  className?: string
}) {
  const screen = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)

  useLayoutEffect(() => {
    const el = screen.current!
    const ro = new ResizeObserver(() => setScale(el.clientWidth / SCREEN_WIDTH))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div className={`phone relative aspect-[9/19.3] ${className}`}>
      {/* side buttons */}
      <span className="absolute top-[18%] -left-[3px] h-[5%] w-[3px] rounded-l bg-[#2b2b30]" />
      <span className="absolute top-[26%] -left-[3px] h-[9%] w-[3px] rounded-l bg-[#2b2b30]" />
      <span className="absolute top-[37%] -left-[3px] h-[9%] w-[3px] rounded-l bg-[#2b2b30]" />
      <span className="absolute top-[28%] -right-[3px] h-[13%] w-[3px] rounded-r bg-[#2b2b30]" />

      {/* body */}
      <div className="absolute inset-0 rounded-[3.2rem] bg-gradient-to-b from-[#3a3a40] via-[#1c1c20] to-[#2e2e34] p-[3px] shadow-[0_40px_120px_-20px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.06)]">
        <div className="h-full w-full rounded-[3rem] bg-black p-[10px]">
          <div ref={screen} className="relative h-full w-full overflow-hidden rounded-[2.4rem] bg-[#0b141a]">
            <div
              className="absolute top-0 left-0 origin-top-left"
              style={{
                width: SCREEN_WIDTH,
                height: scale ? `${100 / scale}%` : '100%',
                transform: `scale(${scale || 1})`,
                visibility: scale ? 'visible' : 'hidden',
              }}
            >
              <ScreenContent>{children}</ScreenContent>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
