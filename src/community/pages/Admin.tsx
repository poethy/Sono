import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { communityText } from '../../i18n/community'
import { Link } from '../../lib/router'
import { deleteSticker, hideSticker, listFlagged, restoreSticker } from '../api'
import { useAuth } from '../auth'
import { publicUrl, type Sticker } from '../supabase'
import { Notice, Page } from '../ui'

/** Moderation queue: hidden or reported stickers. Access is enforced by RLS; this page just hides the UI. */
export function Admin() {
  const t = useT(communityText).admin
  const { profile, loading } = useAuth()
  const [items, setItems] = useState<Sticker[] | null>(null)

  const reload = () => listFlagged().then(setItems).catch(() => setItems([]))
  useEffect(() => {
    if (profile?.is_admin) void reload()
  }, [profile?.is_admin])

  if (loading) return <Page>{null}</Page>
  if (!profile?.is_admin)
    return (
      <Page>
        <Notice>{t.notAdmin}</Notice>
      </Page>
    )

  const act = async (fn: () => Promise<unknown>) => {
    await fn().catch(() => undefined)
    await reload()
  }

  return (
    <Page>
      <h1 className="font-display text-[44px] leading-[0.9] font-extrabold tracking-[-0.04em]">{t.title}</h1>
      <p className="mt-2 mb-8 text-stone-600 dark:text-stone-400">{t.sub}</p>
      {items && items.length === 0 && <Notice>{t.empty}</Notice>}
      <ul className="space-y-3">
        {items?.map((s) => (
          <li key={s.id} className="card flex items-center gap-4 p-3">
            <img src={publicUrl(s.webp_path)} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-stone-100 object-contain dark:bg-stone-800" />
            <div className="min-w-0 flex-1">
              <Link to={`/s/${s.id}`} className="block truncate font-semibold hover:underline">
                {s.title}
              </Link>
              <p className="truncate text-xs text-stone-500">
                @{s.owner?.username} · {t.reports(s.reports_count)} · {s.hidden ? t.hidden : t.visible}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap justify-end gap-2">
              {s.hidden ? (
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => void act(() => restoreSticker(s.id))}>
                  {t.restore}
                </button>
              ) : (
                <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => void act(() => hideSticker(s.id))}>
                  {t.hide}
                </button>
              )}
              <button className="btn px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950" onClick={() => void act(() => deleteSticker(s))}>
                {t.delete}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </Page>
  )
}
