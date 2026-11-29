import { useEffect, useState, type CSSProperties } from 'react'
import { useT } from '../i18n'
import { communityText } from '../i18n/community'
import { STICKERS } from '../landing/stickers'
import { Link } from '../lib/router'
import { listStickers } from './api'
import { publicUrl, supabase } from './supabase'

/** A tile in the strip: a published sticker, or one of the landing's demo memes while there are few. */
interface Tile {
  key: string
  to: string
  image: string
  title: string
  author?: string
  likes?: number
  demo: boolean
}

/** Below this many published stickers the strip is topped up with demo stickers. */
const MIN_TILES = 10

/**
 * "Made by the community" on the landing: two rows of die-cut sticker tiles drifting in opposite
 * directions on volt, with calls to explore and publish. Always shown: until people publish,
 * demo stickers (clearly labelled) keep it from looking empty. Fixed light colours like the rest
 * of the landing.
 */
export function CommunityTeaser() {
  const t = useT(communityText).teaser
  const [real, setReal] = useState<Tile[]>([])

  useEffect(() => {
    if (!supabase) return
    listStickers({ sort: 'popular' })
      .then((rows) =>
        setReal(
          rows.slice(0, 16).map((s) => ({
            key: s.id,
            to: `/s/${s.id}`,
            image: publicUrl(s.webp_path),
            title: s.title,
            author: s.owner?.username,
            likes: s.likes_count,
            demo: false,
          })),
        ),
      )
      .catch(() => undefined)
  }, [])

  const demos: Tile[] = Object.values(STICKERS)
    .filter((s) => s.src)
    .map((s, i) => ({ key: `demo-${s.id}`, to: '/explorar', image: s.src!, title: t.demoTitles[i] ?? '', demo: true }))

  const tiles = [...real]
  for (let i = 0; tiles.length < MIN_TILES; i++) tiles.push({ ...demos[i % demos.length], key: `${demos[i % demos.length].key}-${i}` })
  const half = Math.ceil(tiles.length / 2)
  const rows = [tiles.slice(0, half), tiles.slice(half)]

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
            <p className="max-w-[26rem] text-[16px] leading-relaxed opacity-75 md:text-[18px]">{t.sub}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/explorar"
                className="group inline-flex items-center gap-3 rounded-full bg-ink py-2 pr-2 pl-6 text-[15px] font-semibold text-paper transition hover:scale-[1.03] active:scale-[0.98]"
              >
                {t.cta}
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-volt text-ink transition group-hover:rotate-[-45deg]">→</span>
              </Link>
              <Link
                to="/crear"
                className="inline-flex items-center rounded-full px-5 py-2 text-[15px] font-semibold ring-2 ring-ink/80 transition hover:bg-ink hover:text-paper"
              >
                {t.publish}
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* drifting rows; each row is doubled so the loop is seamless */}
      {/* overflow-x-clip (not hidden) so tilted tiles, their sound badge, hover zoom and titles aren't cut vertically */}
      <div className="marquee-pause mt-10 space-y-2 md:mt-16 md:space-y-4">
        {rows.map((row, r) => (
          <div key={r} className="overflow-x-clip py-5">
            <div className={`marquee-slow flex w-max gap-4 md:gap-6 ${r === 1 ? 'reverse' : ''}`}>
              {[...row, ...row].map((tile, i) => (
                <TileCard key={`${tile.key}-${i}`} tile={tile} tilt={((i + r) % 4) - 1.5} />
              ))}
            </div>
          </div>
        ))}
      </div>
      {real.length < MIN_TILES && <p className="mt-8 px-4 text-center text-[13px] opacity-60">{t.example}</p>}
    </section>
  )
}

function TileCard({ tile, tilt }: { tile: Tile; tilt: number }) {
  return (
    <Link
      to={tile.to}
      className="group block w-[150px] shrink-0 transition duration-300 hover:z-10 hover:scale-105 md:w-[200px]"
      style={{ rotate: `${tilt * 2}deg` } as CSSProperties}
    >
      <div className="relative">
        <img
          src={tile.image}
          alt={tile.title}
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
        <span className="truncate font-semibold">{tile.title}</span>
        {!tile.demo && <span className="shrink-0 tabular-nums opacity-70">♥ {tile.likes}</span>}
      </div>
      {tile.author && <div className="truncate px-1 text-[12px] opacity-60">@{tile.author}</div>}
    </Link>
  )
}
