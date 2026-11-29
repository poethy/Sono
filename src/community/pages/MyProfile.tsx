import { useEffect, useState, type FormEvent } from 'react'
import { useT } from '../../i18n'
import { communityText } from '../../i18n/community'
import { Link, navigate } from '../../lib/router'
import { updateProfile } from '../api'
import { useAuth } from '../auth'
import { USERNAME_RE } from '../supabase'
import { Avatar, Notice, Page } from '../ui'

export function MyProfile() {
  const t = useT(communityText)
  const { session, profile, loading, openSignIn, refreshProfile, signOut } = useAuth()
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [bio, setBio] = useState('')
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'taken' | 'invalid' | 'error'>('idle')

  useEffect(() => {
    if (!profile) return
    setUsername(profile.username)
    setDisplayName(profile.display_name ?? '')
    setBio(profile.bio ?? '')
  }, [profile])

  if (loading) return <Page>{null}</Page>
  if (!session)
    return (
      <Page>
        <Notice>
          <p>{t.me.needSignIn}</p>
          <button className="btn-primary mt-5" onClick={openSignIn}>
            {t.nav.signIn}
          </button>
        </Notice>
      </Page>
    )
  if (!profile) return <Page>{null}</Page>

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const u = username.trim().toLowerCase()
    if (!USERNAME_RE.test(u)) return setState('invalid')
    setState('saving')
    try {
      await updateProfile(profile.id, { username: u, display_name: displayName.trim() || null, bio: bio.trim() || null })
      await refreshProfile()
      setState('saved')
    } catch (err) {
      setState((err as { code?: string }).code === '23505' ? 'taken' : 'error')
    }
  }

  const field =
    'w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-[15px] outline-none focus:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-volt'
  const message = { saved: t.me.saved, taken: t.me.taken, invalid: t.me.invalid, error: t.me.error }[state as string]

  return (
    <Page>
      <div className="mx-auto max-w-lg">
        <div className="mb-8 flex items-center gap-4">
          <Avatar author={profile} size={64} />
          <div>
            <h1 className="font-display text-[36px] leading-none font-extrabold tracking-[-0.04em]">{t.me.title}</h1>
            <Link to={`/u/${profile.username}`} className="mt-1 inline-block text-sm text-stone-500 hover:underline">
              {t.me.viewPublic} →
            </Link>
          </div>
        </div>
        <form onSubmit={save} className="card space-y-5">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t.me.username}</span>
            <div className="flex items-center rounded-2xl border border-stone-300 bg-white pl-4 focus-within:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus-within:border-volt">
              <span className="text-stone-400">@</span>
              <input
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))
                  setState('idle')
                }}
                maxLength={20}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="w-full bg-transparent py-3 pr-4 pl-1 text-[15px] outline-none"
              />
            </div>
            <span className="mt-1 block text-xs text-stone-500">{t.me.usernameHint}</span>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t.me.displayName}</span>
            <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={50} className={field} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t.me.bio}</span>
            <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} rows={3} placeholder={t.me.bioPlaceholder} className={field} />
          </label>
          <div className="flex items-center gap-4">
            <button type="submit" className="btn-primary px-6 py-3" disabled={state === 'saving'}>
              {state === 'saving' ? t.me.saving : t.me.save}
            </button>
            {message && <span className={`text-sm ${state === 'saved' ? 'text-brand-700 dark:text-brand-500' : 'text-red-600'}`}>{message}</span>}
          </div>
        </form>
        <div className="mt-6 flex justify-between text-sm">
          {profile.is_admin ? (
            <Link to="/admin" className="font-medium text-stone-600 hover:underline dark:text-stone-300">
              {t.nav.admin}
            </Link>
          ) : (
            <span />
          )}
          <button
            className="font-medium text-red-600 hover:underline"
            onClick={() => {
              void signOut()
              navigate('/explorar')
            }}
          >
            {t.me.signOut}
          </button>
        </div>
      </div>
    </Page>
  )
}
