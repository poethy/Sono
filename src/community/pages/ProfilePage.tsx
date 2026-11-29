import { useEffect, useState } from 'react'
import { useLang, useT } from '../../i18n'
import { communityText } from '../../i18n/community'
import { Link } from '../../lib/router'
import { getProfileByUsername, listStickers } from '../api'
import { useAuth } from '../auth'
import type { Profile } from '../supabase'
import { Avatar, Notice, Page, StickerGrid } from '../ui'
import { useStickerList } from './Explore'

export function ProfilePage({ username }: { username: string }) {
  const t = useT(communityText)
  const { lang } = useLang()
  const { session } = useAuth()
  const [profile, setProfile] = useState<Profile | null | undefined>(undefined)

  useEffect(() => {
    setProfile(undefined)
    getProfileByUsername(username)
      .then(setProfile)
      .catch(() => setProfile(null))
  }, [username])

  const ownerId = profile?.id
  const list = useStickerList((page) => (ownerId ? listStickers({ sort: 'recent', page, ownerId }) : Promise.resolve([])), ownerId ?? '')
  const mine = !!profile && session?.user.id === profile.id

  if (profile === undefined) return <Page>{null}</Page>
  if (profile === null)
    return (
      <Page>
        <Notice>{t.profile.notFound}</Notice>
      </Page>
    )

  const joined = new Date(profile.created_at).toLocaleDateString(lang, { month: 'long', year: 'numeric' })
  return (
    <Page>
      <section className="mb-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center">
        <Avatar author={profile} size={96} />
        <div className="min-w-0 flex-1">
          <h1 className="font-display truncate text-[40px] leading-[0.95] font-extrabold tracking-[-0.04em] sm:text-[52px]">
            {profile.display_name || profile.username}
          </h1>
          <p className="mt-1 text-stone-500">@{profile.username}</p>
          {profile.bio && <p className="mt-3 max-w-lg text-stone-700 dark:text-stone-300">{profile.bio}</p>}
          <p className="mt-3 text-sm text-stone-500">
            {t.profile.stickers(list.stickers.length)}
            {list.more ? '+' : ''} · {t.profile.joined(joined)}
          </p>
        </div>
        {mine && (
          <Link to="/perfil" className="btn-ghost">
            {t.profile.edit}
          </Link>
        )}
      </section>
      {list.state === 'ready' && list.stickers.length === 0 && <Notice>{mine ? t.profile.emptyMine : t.profile.empty}</Notice>}
      <StickerGrid stickers={list.stickers} liked={list.liked} />
      {list.more && list.state === 'ready' && (
        <div className="mt-8 text-center">
          <button className="btn-ghost" onClick={list.loadMore}>
            {t.explore.loadMore}
          </button>
        </div>
      )}
    </Page>
  )
}
