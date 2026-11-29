import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { communityText } from '../../i18n/community'
import { Link } from '../../lib/router'
import { likedIds, listStickers, PAGE_SIZE, type Sort } from '../api'
import { useAuth } from '../auth'
import type { Sticker } from '../supabase'
import { Notice, Page, StickerGrid } from '../ui'

/**
 * A paged list of stickers plus which ones the signed-in user has liked. `key` identifies the
 * list (sort, owner…): changing it starts again from the first page.
 */
export function useStickerList(load: (page: number) => Promise<Sticker[]>, key: string) {
  const { session } = useAuth()
  const [stickers, setStickers] = useState<Sticker[]>([])
  const [liked, setLiked] = useState<Set<string>>(new Set())
  const [cursor, setCursor] = useState({ key, page: 0 })
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [more, setMore] = useState(false)

  // A new list resets to page 0.
  if (cursor.key !== key) setCursor({ key, page: 0 })
  const page = cursor.key === key ? cursor.page : 0

  useEffect(() => {
    let alive = true
    setState('loading')
    load(page)
      .then((rows) => {
        if (!alive) return
        setStickers((prev) => (page === 0 ? rows : [...prev, ...rows]))
        setMore(rows.length === PAGE_SIZE)
        setState('ready')
      })
      .catch(() => alive && setState('error'))
    return () => {
      alive = false
    }
    // `load` is a new closure every render; the list is identified by `key` and `page`.
  }, [key, page])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return setLiked(new Set())
    likedIds(
      userId,
      stickers.map((s) => s.id),
    )
      .then(setLiked)
      .catch(() => undefined)
  }, [userId, stickers])

  return { stickers, liked, state, more, loadMore: () => setCursor((c) => ({ key: c.key, page: c.page + 1 })) }
}

export function Explore() {
  const t = useT(communityText).explore
  const [sort, setSort] = useState<Sort>('popular')
  const list = useStickerList((page) => listStickers({ sort, page }), sort)

  return (
    <Page>
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[44px] leading-[0.9] font-extrabold tracking-[-0.04em] sm:text-[64px]">{t.title}</h1>
          <p className="mt-3 max-w-md text-stone-600 dark:text-stone-400">{t.sub}</p>
        </div>
        <div className="flex self-start rounded-full bg-stone-100 p-1 text-sm font-semibold sm:self-auto dark:bg-stone-800" role="tablist">
          {(['popular', 'recent'] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={sort === s}
              onClick={() => setSort(s)}
              className={`rounded-full px-4 py-2 transition ${sort === s ? 'bg-ink text-paper dark:bg-volt dark:text-ink' : 'text-stone-500'}`}
            >
              {s === 'popular' ? t.popular : t.recent}
            </button>
          ))}
        </div>
      </div>

      {list.state === 'error' && <Notice>{t.error}</Notice>}
      {list.state === 'ready' && list.stickers.length === 0 && (
        <Notice>
          <p>{t.empty}</p>
          <Link to="/crear" className="btn-primary mt-5">
            {t.emptyCta}
          </Link>
        </Notice>
      )}
      <StickerGrid stickers={list.stickers} liked={list.liked} />
      <div className="mt-8 text-center">
        {list.state === 'loading' && <p className="text-sm text-stone-500">{t.loading}</p>}
        {list.state === 'ready' && list.more && (
          <button className="btn-ghost" onClick={list.loadMore}>
            {t.loadMore}
          </button>
        )}
      </div>
    </Page>
  )
}
