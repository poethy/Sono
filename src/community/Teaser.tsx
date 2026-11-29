import { useEffect, useState, type CSSProperties } from 'react'
import { useT } from '../i18n'
import { communityText } from '../i18n/community'
import { Link } from '../lib/router'
import { listStickers } from './api'
import { publicUrl, supabase, type Sticker } from './supabase'

/** How many published stickers the strip shows: the most liked first, newest breaking ties. */
const LIMIT = 16
/** With fewer stickers than this they sit still; a drifting loop of three looks repetitive. */
const MIN_FOR_MARQUEE = 6
/** From this many on, they're split into two rows drifting in opposite directions. */
const MIN_FOR_TWO_ROWS = 12

/**
 * "Made by the community" on the landing: only stickers people have published, most liked first
 * (the "popular" order falls back to the newest while nobody has likes). Until there are any, an
 * empty state invites people to publish the first one. Fixed light colours like the rest of the landing.
 */
export function CommunityTeaser() {
  const t = useT(communityText).teaser
  const [stickers, setStickers] = useState<Sticker[] | null>(null)

  useEffect(() => {
    if (!supabase) return setStickers([])
    listStickers({ sort: 'popular' })
      .then((rows) => setStickers(rows.slice(0, LIMIT)))
      .catch(() => setStickers([]))
  }, [])

  const empty = stickers !== null && stickers.length === 0
  const n = stickers?.length ?? 0
  const rows = !stickers || n < MIN_FOR_MARQUEE ? [] : n < MIN_FOR_TWO_ROWS ? [stickers] : [stickers.slice(0, Math.ceil(n / 2)), stickers.slice(Math.ceil(n / 2))]

  return (
    <section className="relative overflow-hidden bg-volt py-20 text-ink md:py-28">
      <div className="mx-auto max-w-[1280px] px-4 md:px-8">
        <div className="mb-3 flex items-center gap-3 font-mono text-[12px] tracking-[0.2em] uppercase opacity-70">
          <span className="h-px w-10 bg-ink" />
          {t.kicker}
        </div>
        <div className="grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-end">
          <h2 className="font-display leading-[0.88] font-extrabold tracking-[-0.045em]" style={{ fontSize: 'clamp(44px, 7.5vw, 128px)' }}>
            {t.title[0]}
            <br />
            {t.title[1]}
          </h2>
          <div className="md:justify-self-end">
            <p className="max-w-[26rem] text-[16px] leading-relaxed opacity-75 md:text-[18px]">{empty ? t.empty : t.sub}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to={empty ? '/crear' : '/explorar'}
                className="group inline-flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-6 text-[15px] font-semibold text-paper transition hover:scale-[1.03] active:scale-[0.98]"
              >
                {empty ? t.publishFirst : t.cta}
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-volt text-ink transition group-hover:rotate-[-45deg]">→</span>
              </Link>
              {!empty && (
                <Link
                  to="/crear"
                  className="inline-flex items-center rounded-full px-5 py-2 text-[15px] font-semibold ring-2 ring-ink/80 transition hover:bg-ink hover:text-paper"
                >
                  {t.publish}
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* a few stickers: a still, centred row */}
        {stickers && n > 0 && n < MIN_FOR_MARQUEE && (
          <div className="mt-12 flex flex-wrap justify-center gap-5 py-4 md:mt-16 md:gap-8">
            {stickers.map((s, i) => (
              <TileCard key={s.id} sticker={s} tilt={(i % 4) - 1.5} />
            ))}
          </div>
        )}
      </div>

      {/* many: drifting rows, each doubled so the loop is seamless. overflow-x-clip (not hidden)
          so tilted tiles, their sound badge, hover zoom and titles aren't cut vertically. */}
      {rows.length > 0 && (
        <div className="marquee-pause mt-10 space-y-2 md:mt-16 md:space-y-4">
          {rows.map((row, r) => (
            <div key={r} className="overflow-x-clip py-5">
              <div className={`marquee-slow flex w-max gap-4 md:gap-6 ${r === 1 ? 'reverse' : ''}`}>
                {[...row, ...row].map((s, i) => (
                  <TileCard key={`${s.id}-${i}`} sticker={s} tilt={((i + r) % 4) - 1.5} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

function TileCard({ sticker, tilt }: { sticker: Sticker; tilt: number }) {
  return (
    <Link
      to={`/s/${sticker.id}`}
      className="group block w-[150px] shrink-0 transition duration-300 hover:z-10 hover:scale-105 md:w-[200px]"
      style={{ rotate: `${tilt * 2}deg` } as CSSProperties}
    >
      <div className="relative">
        <img
          src={publicUrl(sticker.webp_path)}
          alt={sticker.title}
          loading="lazy"
          draggable={false}
          className="aspect-square w-full rounded-[26%] bg-paper object-cover shadow-[0_18px_40px_-14px_rgba(13,13,11,0.45)]"
        />
        {/* sound badge, like the hero stickers */}
        <span className="absolute -top-2 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-ink text-volt shadow-lg" aria-hidden>
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <path d="M16 8.5c1.3 1 2 2.2 2 3.5s-.7 2.5-2 3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 px-1 text-[13px]">
        <span className="truncate font-semibold">{sticker.title}</span>
        <span className="shrink-0 tabular-nums opacity-70">♥ {sticker.likes_count}</span>
      </div>
      {sticker.owner && <div className="truncate px-1 text-[12px] opacity-60">@{sticker.owner.username}</div>}
    </Link>
  )
}
