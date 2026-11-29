import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { communityText } from '../i18n/community'
import { Link } from '../lib/router'
import { listStickers } from './api'
import { publicUrl, supabase, type Sticker } from './supabase'

/**
 * "Most liked" strip on the landing. Renders nothing until there are stickers to show (or when the
 * backend isn't configured). Fixed light colours: the landing ignores the editor's dark theme.
 */
export function CommunityTeaser() {
  const t = useT(communityText).teaser
  const [stickers, setStickers] = useState<Sticker[]>([])

  useEffect(() => {
    if (!supabase) return
    listStickers({ sort: 'popular' })
      .then((rows) => setStickers(rows.slice(0, 8)))
      .catch(() => undefined)
  }, [])

  if (stickers.length === 0) return null
  return (
    <section className="bg-paper px-4 pb-24 text-ink md:px-8 md:pb-32">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-3 font-mono text-[12px] tracking-[0.2em] uppercase opacity-60">
              <span className="h-px w-10 bg-ink" />
              {t.kicker}
            </div>
            <h2 className="font-display leading-[0.9] font-extrabold tracking-[-0.04em]" style={{ fontSize: 'clamp(40px, 6vw, 96px)' }}>
              {t.title}
            </h2>
          </div>
          <Link to="/explorar" className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[15px] font-semibold text-paper transition hover:bg-ink-2">
            {t.cta} →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:gap-4">
          {stickers.map((s) => (
            <Link key={s.id} to={`/s/${s.id}`} className="group block rounded-[24px] bg-white p-2.5 transition hover:-translate-y-1">
              <img src={publicUrl(s.webp_path)} alt={s.title} loading="lazy" className="aspect-square w-full rounded-[18px] bg-paper-2 object-contain" />
              <div className="flex items-center justify-between gap-2 px-1.5 pt-2.5 pb-1">
                <span className="truncate text-sm font-semibold">{s.title}</span>
                <span className="shrink-0 text-xs text-ink/50 tabular-nums">♥ {s.likes_count}</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
