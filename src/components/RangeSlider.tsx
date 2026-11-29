import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { useT } from '../i18n'
import { editorText } from '../i18n/editor'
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

type Drag = { kind: 'start' | 'end' | 'range'; originT: number; originStart: number; originEnd: number; view: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const STEP = 0.1
/**
 * When the media is much longer than the selection (a 3-minute song for a 5-second sticker), the
 * selection would be a sliver too thin to grab on a phone. Then the track zooms in to show
 * ZOOM × max seconds around the selection, and a mini-map of the whole file below lets you jump.
 */
const ZOOM = 4
/** Nudge for the ±1 s buttons. */
const NUDGE = 1

/** Waveform as one SVG path (one element even for thousands of bars, which keeps phones smooth). */
function Wave({ peaks, className }: { peaks: number[]; className: string }) {
  const d = useMemo(
    () =>
      peaks
        .map((v, i) => {
          const h = Math.max(6, v * 90)
          return `M${i + 0.15} ${(100 - h) / 2}h0.7v${h}h-0.7z`
        })
        .join(''),
    [peaks],
  )
  return (
    <svg className={className} viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="currentColor" />
    </svg>
  )
}

/** Timeline with two handles; the selected region can also be dragged as a whole. */
export function RangeSlider({ total, start, end, min, max, onChange, thumbnails, peaks, label }: Props) {
  const text = useT(editorText).slider
  const track = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const fixedLength = min >= max - 0.001
  const length = end - start

  const zoomed = total > max * ZOOM
  const span = zoomed ? max * ZOOM : total
  const [view, setView] = useState(0)
  const centreOn = (t: number) => setView(clamp(t - span / 2, 0, Math.max(0, total - span)))

  // Keep the selection in view when it moves from outside the track (map, buttons, a new file).
  useEffect(() => {
    if (!zoomed) return setView(0)
    if (drag.current) return
    if (start < view || end > view + span) centreOn((start + end) / 2)
    // `view` is left out on purpose: the track's own panning shouldn't snap it back.
  }, [start, end, zoomed, span, total])

  const timeAt = (clientX: number, v = view) => {
    const r = track.current!.getBoundingClientRect()
    return clamp(v + ((clientX - r.left) / r.width) * span, 0, total)
  }

  /** While dragging, the selection stays inside the part of the track you can see. */
  const apply = (kind: Drag['kind'], s0: number, e0: number, t: number, delta: number, v: number) => {
    const lo = zoomed ? v : 0
    const hi = zoomed ? Math.min(total, v + span) : total
    if (kind === 'start') {
      onChange(clamp(t, Math.max(lo, e0 - max), e0 - min), e0)
    } else if (kind === 'end') {
      onChange(s0, clamp(t, s0 + min, Math.min(hi, s0 + max)))
    } else {
      const len = e0 - s0
      const s = clamp(s0 + delta, lo, hi - len)
      onChange(s, s + len)
    }
  }

  const onDown = (kind: Drag['kind']) => (e: PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { kind: fixedLength ? 'range' : kind, originT: timeAt(e.clientX), originStart: start, originEnd: end, view }
  }
  const onMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    const t = timeAt(e.clientX, d.view)
    apply(d.kind, d.originStart, d.originEnd, t, t - d.originT, d.view)
  }
  const onUp = () => {
    drag.current = null
  }
  /** Clicking the bare track moves the selection so it is centred on the click. */
  const onTrackDown = (e: PointerEvent) => {
    const t = timeAt(e.clientX)
    const lo = zoomed ? view : 0
    const hi = zoomed ? Math.min(total, view + span) : total
    const s = clamp(t - length / 2, lo, hi - length)
    onChange(s, s + length)
  }

  /** Mini-map: tap or drag anywhere to move the selection there. */
  const mapMove = (e: PointerEvent) => {
    const r = mapRef.current!.getBoundingClientRect()
    const t = clamp(((e.clientX - r.left) / r.width) * total, 0, total)
    const s = clamp(t - length / 2, 0, total - length)
    onChange(s, s + length)
    centreOn(s + length / 2)
  }
  const mapDown = (e: PointerEvent) => {
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    mapMove(e)
  }

  const nudge = (dir: number) => {
    const s = clamp(start + dir * NUDGE, 0, total - length)
    onChange(s, s + length)
  }

  const onKey = (kind: Drag['kind']) => (e: KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!dir) return
    e.preventDefault()
    const k = fixedLength ? 'range' : kind
    const delta = dir * (e.shiftKey ? 1 : STEP)
    apply(k, start, end, (k === 'start' ? start : end) + delta, delta, view)
  }

  /** Position on the (possibly zoomed) track. */
  const pct = (t: number) => `${((t - view) / span) * 100}%`
  const mapPct = (t: number) => `${(t / total) * 100}%`
  // The full-length strip (thumbnails + waveform), stretched and shifted so the view fills the track.
  const strip = { left: `${(-view / span) * 100}%`, width: `${(total / span) * 100}%` }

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
          <div className="absolute inset-y-0" style={strip}>
            {thumbnails && thumbnails.length > 0 && (
              <div className="absolute inset-0 flex">
                {thumbnails.map((src, i) => (
                  <img key={i} src={src} alt="" className="h-full min-w-0 flex-1 object-cover" draggable={false} />
                ))}
              </div>
            )}
            {peaks && peaks.length > 0 && <Wave peaks={peaks} className="absolute inset-0 h-full w-full text-stone-400 dark:text-stone-600" />}
          </div>
          {/* dim outside the selection */}
          <div className="absolute inset-y-0 left-0 bg-black/50" style={{ width: `max(0%, ${pct(start)})` }} />
          <div className="absolute inset-y-0 right-0 bg-black/50" style={{ left: `min(100%, ${pct(end)})` }} />
        </div>
        <div
          className="absolute inset-y-0 cursor-grab border-y-4 border-brand-500 active:cursor-grabbing"
          style={{ left: pct(start), width: `${(length / span) * 100}%` }}
          onPointerDown={onDown('range')}
          onPointerMove={onMove}
          onPointerUp={onUp}
        />
        {(['start', 'end'] as const).map((k) => (
          <div
            key={k}
            role="slider"
            tabIndex={0}
            aria-label={k === 'start' ? text.start : text.end}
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

      {zoomed && (
        <div className="mt-3 flex items-center gap-2">
          <button type="button" className="btn-ghost shrink-0 px-3 py-1.5 text-xs tabular-nums" onClick={() => nudge(-1)} aria-label={text.back}>
            −1 s
          </button>
          {/* mini-map of the whole file */}
          <div
            ref={mapRef}
            className="relative h-8 flex-1 cursor-pointer touch-none overflow-hidden rounded-lg bg-stone-200 dark:bg-stone-800"
            onPointerDown={mapDown}
            onPointerMove={(e) => e.buttons && mapMove(e)}
            role="slider"
            aria-label={text.map}
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={start}
          >
            {thumbnails && thumbnails.length > 0 && (
              <div className="pointer-events-none absolute inset-0 flex opacity-70">
                {thumbnails.map((src, i) => (
                  <img key={i} src={src} alt="" className="h-full min-w-0 flex-1 object-cover" draggable={false} />
                ))}
              </div>
            )}
            {peaks && peaks.length > 0 && <Wave peaks={peaks} className="pointer-events-none absolute inset-0 h-full w-full text-stone-400 dark:text-stone-600" />}
            {/* the part shown in the track above */}
            <div className="pointer-events-none absolute inset-y-0 border-x border-stone-500/60 bg-white/25 dark:bg-white/10" style={{ left: mapPct(view), width: mapPct(span) }} />
            {/* the selection */}
            <div className="pointer-events-none absolute inset-y-0 min-w-[3px] rounded-sm bg-brand-500" style={{ left: mapPct(start), width: mapPct(length) }} />
          </div>
          <button type="button" className="btn-ghost shrink-0 px-3 py-1.5 text-xs tabular-nums" onClick={() => nudge(1)} aria-label={text.forward}>
            +1 s
          </button>
        </div>
      )}
      {zoomed && <p className="mt-1.5 text-center text-[11px] text-stone-400">{text.mapHint}</p>}
    </div>
  )
}
