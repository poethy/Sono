import { useEffect, useState } from 'react'
import { useT } from '../../i18n'
import { communityText } from '../../i18n/community'
import { Link, navigate } from '../../lib/router'
import { isIOS } from '../../lib/share'
import { deleteSticker, getSticker, likedIds, reportSticker } from '../api'
import { useAuth } from '../auth'
import type { Sticker } from '../supabase'
import { Avatar, DownloadButton, LikeButton, Notice, Page, ReportDialog, StickerMedia, useLike } from '../ui'

export function StickerPage({ id }: { id: string }) {
  const t = useT(communityText).sticker
  const { session } = useAuth()
  const userId = session?.user.id
  const [sticker, setSticker] = useState<Sticker | null | undefined>(undefined)
  const [liked, setLiked] = useState(false)

  // Reloaded on sign-in too: an owner can see their own hidden sticker.
  useEffect(() => {
    setSticker(undefined)
    getSticker(id)
      .then(setSticker)
      .catch(() => setSticker(null))
  }, [id, userId])

  useEffect(() => {
    if (!userId || !sticker) return setLiked(false)
    likedIds(userId, [sticker.id])
      .then((s) => setLiked(s.has(sticker.id)))
      .catch(() => undefined)
  }, [userId, sticker])

  return (
    <Page>
      <Link to="/explorar" className="mb-6 inline-block text-sm font-medium text-stone-500 hover:underline">
        {t.back}
      </Link>
      {sticker === undefined ? null : sticker === null ? <Notice>{t.notFound}</Notice> : <Detail sticker={sticker} liked={liked} />}
    </Page>
  )
}

function Detail({ sticker, liked }: { sticker: Sticker; liked: boolean }) {
  const t = useT(communityText).sticker
  const { session, profile, openSignIn } = useAuth()
  const like = useLike(sticker, liked)
  const [reporting, setReporting] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const mine = session?.user.id === sticker.owner_id
  const canDelete = mine || !!profile?.is_admin

  const share = async () => {
    const url = `${window.location.origin}/s/${sticker.id}`
    if (navigator.share) {
      await navigator.share({ title: sticker.title, url }).catch(() => undefined)
    } else {
      await navigator.clipboard.writeText(url).catch(() => undefined)
      setNote(t.copied)
    }
  }

  const sendReport = async (reason: string) => {
    setReporting(false)
    if (!session) return
    await reportSticker(session.user.id, sticker.id, reason).catch(() => undefined)
    setNote(t.reported)
  }

  const remove = async () => {
    if (!window.confirm(t.confirmDelete)) return
    await deleteSticker(sticker)
    navigate(sticker.owner ? `/u/${sticker.owner.username}` : '/explorar')
  }

  return (
    <div className="grid gap-8 md:grid-cols-[minmax(0,420px)_1fr] md:items-start">
      <div>
        <StickerMedia sticker={sticker} big />
        <p className="mt-2 text-center text-xs text-stone-500">{t.tapToPlay}</p>
      </div>
      <div>
        {sticker.hidden && <p className="mb-4 rounded-2xl bg-stone-100 p-3 text-sm text-stone-700 dark:bg-stone-800 dark:text-stone-300">{t.hidden}</p>}
        <h1 className="font-display text-[40px] leading-[0.95] font-extrabold tracking-[-0.04em] break-words sm:text-[56px]">{sticker.title}</h1>
        {sticker.owner && (
          <Link
            to={`/u/${sticker.owner.username}`}
            className="mt-4 inline-flex items-center gap-3 rounded-full py-1 pr-4 pl-1 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <Avatar author={sticker.owner} size={36} />
            <span>
              <span className="block text-sm font-semibold">{sticker.owner.display_name || sticker.owner.username}</span>
              <span className="block text-xs text-stone-500">@{sticker.owner.username}</span>
            </span>
          </Link>
        )}
        <p className="mt-4 text-sm text-stone-500">
          {t.likes(like.count)} · {t.downloads(sticker.downloads_count)} · {sticker.duration.toFixed(1)} s
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          <LikeButton big liked={like.liked} count={like.count} onClick={() => void like.toggle()} />
          <DownloadButton big sticker={sticker} />
          <button className="btn-ghost px-5 py-3 text-[15px]" onClick={() => void share()}>
            {t.share}
          </button>
        </div>
        {isIOS() && <p className="mt-3 text-xs text-stone-500">{t.iosHint}</p>}
        <p className="mt-6 max-w-md text-sm text-stone-600 dark:text-stone-400">{t.howTo}</p>
        {note && <p className="mt-4 text-sm font-medium text-brand-700 dark:text-brand-500">{note}</p>}
        <div className="mt-8 flex gap-4 border-t border-stone-200 pt-4 text-sm dark:border-stone-800">
          {!mine && (
            <button className="text-stone-500 hover:underline" onClick={() => (session ? setReporting(true) : openSignIn())}>
              {t.report}
            </button>
          )}
          {canDelete && (
            <button className="text-red-600 hover:underline" onClick={() => void remove()}>
              {t.delete}
            </button>
          )}
        </div>
      </div>
      {reporting && <ReportDialog onSend={(r) => void sendReport(r)} onClose={() => setReporting(false)} />}
    </div>
  )
}
