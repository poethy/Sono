import { useState, type FormEvent } from 'react'
import { useT } from '../i18n'
import { communityText } from '../i18n/community'
import type { ExportResult } from '../lib/exporters'
import { Link } from '../lib/router'
import { publishSticker } from './api'
import { useAuth } from './auth'
import { supabase } from './supabase'

/** Same cap as the storage bucket (supabase/migrations/0001_community.sql). */
const MAX_BYTES = 2 * 1024 * 1024

/** "Publish on Sono" on the export screen. Optional: nothing leaves the device unless this is used. */
export function PublishCard({ result, duration, className = '' }: { result: ExportResult; duration: number; className?: string }) {
  const t = useT(communityText).publish
  const { session, openSignIn } = useAuth()
  const [title, setTitle] = useState('')
  const [rights, setRights] = useState(false)
  const [state, setState] = useState<{ status: 'idle' | 'working' | 'error' } | { status: 'done'; id: string }>({ status: 'idle' })

  if (!supabase) return null
  const tooBig = result.mp4.size > MAX_BYTES || result.webp.size > MAX_BYTES

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!session) return openSignIn()
    if (!title.trim() || !rights || tooBig) return
    setState({ status: 'working' })
    try {
      const id = await publishSticker({
        userId: session.user.id,
        title: title.trim(),
        mp4: result.mp4,
        webp: result.webp,
        duration: Math.min(10, Math.max(0.1, duration)),
      })
      setState({ status: 'done', id })
    } catch (err) {
      console.error(err)
      setState({ status: 'error' })
    }
  }

  return (
    <div className={`card ${className}`}>
      <h2 className="font-semibold">{t.title}</h2>
      <p className="mt-1 text-sm text-stone-500">{t.sub}</p>
      {state.status === 'done' ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <span className="font-medium text-brand-700 dark:text-brand-500">{t.done}</span>
          <Link to={`/s/${state.id}`} className="btn-primary">
            {t.view} →
          </Link>
        </div>
      ) : tooBig ? (
        <p className="mt-4 text-sm text-red-600">{t.tooBig}</p>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">{t.titleLabel}</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={60}
              required
              placeholder={t.titlePlaceholder}
              className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-[15px] outline-none focus:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-volt"
            />
          </label>
          <label className="flex items-start gap-3 text-sm text-stone-700 dark:text-stone-300">
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-brand-600" />
            {t.rights}
          </label>
          {session ? (
            <button type="submit" className="btn-primary w-full py-3" disabled={!title.trim() || !rights || state.status === 'working'}>
              {state.status === 'working' ? t.publishing : t.publish}
            </button>
          ) : (
            <button type="button" className="btn-primary w-full py-3" onClick={openSignIn}>
              {t.signInFirst}
            </button>
          )}
          {state.status === 'error' && <p className="text-sm text-red-600">{t.error}</p>}
        </form>
      )}
    </div>
  )
}
