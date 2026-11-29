import { useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { formatSeconds } from '../lib/media'

interface Props {
  total: number
  start: number
  end: number
  /** Shortest allowed selection. */
  min: number
  /** Longest allowed selection. */
  max: number
  onChange: (start: number, end: number) => void
  thumbnails?: string[]
  peaks?: number[]
  label: string
}

type Drag = { kind: 'start' | 'end' | 'range'; originT: number; originStart: number; originEnd: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const STEP = 0.1

/** Timeline with two handles; the selected region can also be dragged as a whole. */
export function RangeSlider({ total, start, end, min, max, onChange, thumbnails, peaks, label }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const fixedLength = min >= max - 0.001

  const timeAt = (clientX: number) => {
    const r = track.current!.getBoundingClientRect()
    return clamp(((clientX - r.left) / r.width) * total, 0, total)
  }

  const apply = (kind: Drag['kind'], s0: number, e0: number, t: number, delta: number) => {
    if (kind === 'start') {
      const s = clamp(t, Math.max(0, e0 - max), e0 - min)
      onChange(s, e0)
    } else if (kind === 'end') {
      const e = clamp(t, s0 + min, Math.min(total, s0 + max))
      onChange(s0, e)
    } else {
      const len = e0 - s0
      const s = clamp(s0 + delta, 0, total - len)
      onChange(s, s + len)
    }
  }

  const onDown = (kind: Drag['kind']) => (e: PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { kind: fixedLength ? 'range' : kind, originT: timeAt(e.clientX), originStart: start, originEnd: end }
  }
  const onMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const t = timeAt(e.clientX)
    apply(d.kind, d.originStart, d.originEnd, t, t - d.originT)
  }
  const onUp = () => {
    drag.current = null
  }
  /** Clicking the bare track moves the selection so it is centred on the click. */
  const onTrackDown = (e: PointerEvent) => {
    const t = timeAt(e.clientX)
    const len = end - start
    const s = clamp(t - len / 2, 0, total - len)
    onChange(s, s + len)
  }

  const onKey = (kind: Drag['kind']) => (e: KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const k = fixedLength ? 'range' : kind
    const delta = dir * (e.shiftKey ? 1 : STEP)
    apply(k, start, end, (k === 'start' ? start : end) + delta, delta)
  }

  const pct = (t: number) => `${(t / total) * 100}%`
  const length = end - start

  return (
    <div className="select-none">
      <div className="mb-2 flex items-baseline justify-between text-xs text-stone-500 dark:text-stone-400">
        <span>{label}</span>
        <span className="tabular-nums">
          {formatSeconds(start)} – {formatSeconds(end)} ·{' '}
          <strong className={length > max + 0.01 ? 'text-red-600' : 'text-brand-700 dark:text-brand-500'}>
            {formatSeconds(length)}
          </strong>
        </span>
      </div>
      <div
        ref={track}
        className="relative mx-2 h-14 cursor-pointer touch-none rounded-xl bg-stone-200 dark:bg-stone-800"
        onPointerDown={onTrackDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-xl">
        {thumbnails && thumbnails.length > 0 && (
          <div className="absolute inset-0 flex">
            {thumbnails.map((src, i) => (
              <img key={i} src={src} alt="" className="h-full min-w-0 flex-1 object-cover" draggable={false} />
            ))}
          </div>
        )}
        {peaks && peaks.length > 0 && (
          <div className="absolute inset-0 flex items-center gap-px px-px">
            {peaks.map((v, i) => (
              <div
                key={i}
                className="flex-1 rounded-full bg-stone-400 dark:bg-stone-600"
                style={{ height: `${Math.max(6, v * 90)}%` }}
              />
            ))}
          </div>
        )}
        {/* dim outside the selection */}
        <div className="pointer-events-none absolute inset-y-0 left-0 bg-black/50" style={{ width: pct(start) }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 bg-black/50" style={{ left: pct(end) }} />
        </div>
        <div
          className="absolute inset-y-0 cursor-grab border-y-4 border-brand-500 active:cursor-grabbing"
          style={{ left: pct(start), width: pct(length) }}
          onPointerDown={onDown('range')}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
        {(['start', 'end'] as const).map((k) => (
          <div
            key={k}
            role="slider"
            tabIndex={0}
            aria-label={k === 'start' ? 'Inicio' : 'Fin'}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={k === 'start' ? start : end}
            className="absolute inset-y-0 z-10 flex w-4 -translate-x-1/2 cursor-ew-resize items-center justify-center rounded-md bg-brand-500 outline-none before:absolute before:inset-y-0 before:-inset-x-3 before:content-[''] focus-visible:ring-2 focus-visible:ring-brand-700"
            style={{ left: pct(k === 'start' ? start : end) }}
            onPointerDown={onDown(k)}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onKeyDown={onKey(k)}
          >
            <div className="h-5 w-0.5 rounded bg-ink/60" />
          </div>
        ))}
      </div>
    </div>
  )
}
