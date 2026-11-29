import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LangToggle, useT } from '../i18n'
import { communityText } from '../i18n/community'
import { Link, navigate } from '../lib/router'
import { detectPlatform, downloadBlob, shareFile } from '../lib/share'
import { ThemeToggle } from '../components/ThemeToggle'
import { countDownload, setLike } from './api'
import { useAuth } from './auth'
import { publicUrl, supabase, type Author, type Sticker } from './supabase'

/* ---------------------------------------------------------------- layout */

export function CommunityHeader() {
  const t = useT(communityText).nav
  return (
    <header className="px-3 pt-3 md:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full bg-white/70 py-2 pr-2 pl-4 ring-1 ring-stone-900/10 backdrop-blur dark:bg-stone-900/80 dark:ring-white/10">
        <Link to="/" className="font-display flex items-center gap-2 text-[19px] font-extrabold tracking-[-0.03em]">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          <span className="max-[400px]:sr-only">sono</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium sm:gap-2">
          <Link to="/explorar" className="rounded-full px-3 py-2 text-stone-600 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800">
            {t.explore}
          </Link>
          <Link to="/crear" className="hidden rounded-full px-3 py-2 text-stone-600 hover:bg-stone-100 sm:block dark:text-stone-300 dark:hover:bg-stone-800">
            {t.create}
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden sm:block">
            <LangToggle />
          </span>
          <ThemeToggle />
          <AccountButton />
        </div>
      </div>
    </header>
  )
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen pb-16">
      <CommunityHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">{children}</main>
    </div>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  return <div className="card py-12 text-center text-stone-500">{children}</div>
}

/**
 * The account control for any header: the avatar menu when signed in, "Sign in" otherwise (an icon
 * on narrow phones). `light` keeps light colours whatever the theme, for the always-cream landing.
 */
export function AccountButton({ light = false }: { light?: boolean }) {
  const t = useT(communityText).nav
  const { session, loading, openSignIn } = useAuth()
  if (!supabase) return null
  if (loading) return <span className="block h-9 w-9" aria-hidden />
  if (session) return <UserMenu light={light} />
  return (
    <button
      type="button"
      onClick={openSignIn}
      aria-label={t.signIn}
      className={`flex h-9 items-center justify-center gap-2 rounded-full bg-stone-100 px-2.5 text-[14px] font-semibold text-stone-800 transition hover:bg-stone-200 sm:px-4 ${
        light ? '' : 'dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] sm:hidden" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </svg>
      <span className="hidden sm:inline">{t.signIn}</span>
    </button>
  )
}

/** Avatar button with a dropdown: view my profile, profile settings, moderation (admins), sign out. */
function UserMenu({ light = false }: { light?: boolean }) {
  const t = useT(communityText).nav
  const { profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const item = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-stone-100 dark:hover:bg-stone-800'
  const close = () => setOpen(false)
  // Drop the dark-theme variants on the landing, which is always light.
  const d = (cls: string) => (light ? cls.replace(/dark:\S+/g, '') : cls)

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t.myProfile}
        title={t.myProfile}
        className={`block rounded-full ring-2 transition ${open ? 'ring-volt' : 'ring-transparent hover:ring-volt'}`}
      >
        <Avatar author={profile} size={36} />
      </button>
      {open && (
        <div
          role="menu"
          className={d('absolute top-[calc(100%+10px)] right-0 z-50 w-60 rounded-2xl border border-stone-200 bg-white p-1.5 text-stone-900 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.35)] dark:border-white/10 dark:bg-stone-900 dark:text-stone-100')}
        >
          {profile && (
            <div className={d('mb-1 border-b border-stone-200 px-3 pt-2 pb-3 dark:border-white/10')}>
              <div className="truncate text-sm font-semibold">{profile.display_name || profile.username}</div>
              <div className="truncate text-xs text-stone-500">@{profile.username}</div>
            </div>
          )}
          {profile && (
            <Link role="menuitem" to={`/u/${profile.username}`} onClick={close} className={d(item)}>
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] text-stone-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <circle cx="12" cy="8" r="4" />
                <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
              </svg>
              {t.viewProfile}
            </Link>
          )}
          <Link role="menuitem" to="/perfil" onClick={close} className={d(item)}>
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] text-stone-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
            </svg>
            {t.settings}
          </Link>
          {profile?.is_admin && (
            <Link role="menuitem" to="/admin" onClick={close} className={d(item)}>
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] text-stone-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
                <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z" />
              </svg>
              {t.admin}
            </Link>
          )}
          <div className={d('my-1 border-t border-stone-200 dark:border-white/10')} />
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              close()
              void signOut()
              navigate('/explorar')
            }}
            className={`${d(item)} text-red-600`}
          >
            <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H4" />
            </svg>
            {t.signOut}
          </button>
        </div>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- avatar */

export function Avatar({ author, size = 40 }: { author: Partial<Author> | null; size?: number }) {
  const name = author?.display_name || author?.username || '?'
  if (author?.avatar_url)
    return <img src={author.avatar_url} alt="" referrerPolicy="no-referrer" className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
  return (
    <span
      className="font-display flex shrink-0 items-center justify-center rounded-full bg-volt font-extrabold text-ink uppercase"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {name[0]}
    </span>
  )
}

/* ---------------------------------------------------------------- playback */

/** Only one sticker plays at a time across the page. */
let current: HTMLVideoElement | null = null

export function StickerMedia({ sticker, className = '', big = false }: { sticker: Sticker; className?: string; big?: boolean }) {
  const t = useT(communityText).card
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const v = video.current
    return () => {
      if (current === v) current = null
    }
  }, [])

  const toggle = () => {
    const v = video.current
    if (!v) return
    if (playing) {
      v.pause()
      return
    }
    if (current && current !== v) current.pause()
    current = v
    v.currentTime = 0
    void v.play()
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={playing ? t.stop : t.play}
      className={`group relative block aspect-square w-full overflow-hidden rounded-[20px] bg-stone-100 dark:bg-stone-800 ${className}`}
    >
      {/* the animated WebP is the silent preview; the MP4 plays with sound on top when tapped */}
      <img src={publicUrl(sticker.webp_path)} alt={sticker.title} loading="lazy" className="absolute inset-0 h-full w-full object-contain" draggable={false} />
      <video
        ref={video}
        src={publicUrl(sticker.mp4_path)}
        preload="none"
        playsInline
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={`absolute inset-0 h-full w-full object-contain transition-opacity ${playing ? 'opacity-100' : 'opacity-0'}`}
      />
      <span
        className={`absolute flex items-center justify-center rounded-full bg-ink/80 text-volt transition ${
          big ? 'right-4 bottom-4 h-14 w-14' : 'right-2.5 bottom-2.5 h-10 w-10'
        } ${playing ? 'scale-95' : 'group-hover:scale-105'}`}
        aria-hidden
      >
        {playing ? (
          <svg viewBox="0 0 24 24" className={big ? 'h-6 w-6' : 'h-4 w-4'} fill="currentColor">
            <rect x="6" y="5" width="4" height="14" rx="1" />
            <rect x="14" y="5" width="4" height="14" rx="1" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className={big ? 'h-6 w-6' : 'h-4 w-4'} fill="currentColor">
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <path d="M16 8.5c1.3 1 2 2.2 2 3.5s-.7 2.5-2 3.5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
          </svg>
        )}
      </span>
    </button>
  )
}

/* ---------------------------------------------------------------- like + download */

export function useLike(sticker: Sticker, initiallyLiked: boolean) {
  const { session, openSignIn } = useAuth()
  const [liked, setLiked] = useState(initiallyLiked)
  const [count, setCount] = useState(sticker.likes_count)
  useEffect(() => setLiked(initiallyLiked), [initiallyLiked])
  useEffect(() => setCount(sticker.likes_count), [sticker.likes_count])

  const toggle = async () => {
    if (!session) return openSignIn()
    const next = !liked
    setLiked(next) // optimistic
    setCount((c) => c + (next ? 1 : -1))
    try {
      await setLike(session.user.id, sticker.id, next)
    } catch {
      setLiked(!next)
      setCount((c) => c + (next ? -1 : 1))
    }
  }
  return { liked, count, toggle }
}

export function LikeButton({ liked, count, onClick, big = false }: { liked: boolean; count: number; onClick: () => void; big?: boolean }) {
  const t = useT(communityText).card
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={liked}
      aria-label={liked ? t.unlike : t.like}
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold tabular-nums transition active:scale-95 ${
        big ? 'px-5 py-3 text-[15px]' : 'px-3 py-1.5 text-[13px]'
      } ${liked ? 'bg-ink text-volt dark:bg-volt dark:text-ink' : 'bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'}`}
    >
      <svg viewBox="0 0 24 24" className={big ? 'h-5 w-5' : 'h-4 w-4'} fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
        <path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.6 4.5 7 4.5c2 0 3.3 1 5 3 1.7-2 3-3 5-3 3.4 0 5.6 3.5 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z" />
      </svg>
      {count}
    </button>
  )
}

const fileName = (s: Sticker) =>
  `${
    s.title
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase() || 'sticker'
  }.mp4`

/**
 * Downloads the MP4. Files live on another origin, so they're fetched as a blob first. On iPhone
 * the share sheet ("Save Video" → Photos) needs a fresh tap, so the first tap prepares the file and
 * the button turns into "Save".
 */
export function useDownload(sticker: Sticker) {
  const [state, setState] = useState<'idle' | 'loading' | 'ready'>('idle')
  const file = useRef<File | null>(null)

  const fetchFile = async () => {
    if (file.current) return file.current
    const res = await fetch(publicUrl(sticker.mp4_path))
    if (!res.ok) throw new Error(String(res.status))
    file.current = new File([await res.blob()], fileName(sticker), { type: 'video/mp4' })
    return file.current
  }

  const run = async () => {
    try {
      if (state === 'ready' && file.current) {
        void shareFile(file.current)
        setState('idle')
        return
      }
      setState('loading')
      const f = await fetchFile()
      void countDownload(sticker.id).catch(() => undefined)
      if (detectPlatform(f) === 'ios-share') return setState('ready')
      downloadBlob(f, f.name)
      setState('idle')
    } catch {
      setState('idle')
      window.open(publicUrl(sticker.mp4_path), '_blank', 'noopener')
    }
  }
  return { state, run }
}

export function DownloadButton({ sticker, big = false }: { sticker: Sticker; big?: boolean }) {
  const t = useT(communityText).card
  const { state, run } = useDownload(sticker)
  return (
    <button
      type="button"
      onClick={() => void run()}
      disabled={state === 'loading'}
      aria-label={state === 'ready' ? t.save : t.download}
      title={state === 'ready' ? t.save : t.download}
      className={`inline-flex items-center gap-2 rounded-full font-semibold transition active:scale-95 disabled:opacity-60 ${
        big ? 'btn-primary px-5 py-3 text-[15px]' : 'h-8 w-8 justify-center bg-stone-100 text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700'
      } ${state === 'ready' && !big ? 'w-auto bg-volt px-3 text-ink' : ''}`}
    >
      <svg viewBox="0 0 24 24" className={big ? 'h-5 w-5' : 'h-4 w-4'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />
      </svg>
      {big ? (state === 'loading' ? t.preparing : state === 'ready' ? t.save : t.download) : state === 'ready' ? t.save : null}
    </button>
  )
}

/* ---------------------------------------------------------------- card + grid */

export function StickerCard({ sticker, liked }: { sticker: Sticker; liked: boolean }) {
  const t = useT(communityText).card
  const like = useLike(sticker, liked)
  return (
    <article className="flex flex-col gap-2.5 rounded-[24px] border border-stone-200/70 bg-white p-2.5 dark:border-white/5 dark:bg-stone-900">
      <StickerMedia sticker={sticker} />
      <div className="flex items-start justify-between gap-2 px-1">
        <div className="min-w-0">
          <Link to={`/s/${sticker.id}`} className="block truncate text-[15px] font-semibold hover:underline">
            {sticker.title}
          </Link>
          {sticker.owner && (
            <Link to={`/u/${sticker.owner.username}`} className="block truncate text-xs text-stone-500 hover:underline">
              {t.by} @{sticker.owner.username}
            </Link>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between px-1 pb-1">
        <LikeButton liked={like.liked} count={like.count} onClick={() => void like.toggle()} />
        <DownloadButton sticker={sticker} />
      </div>
    </article>
  )
}

export function StickerGrid({ stickers, liked }: { stickers: Sticker[]; liked: Set<string> }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {stickers.map((s) => (
        <StickerCard key={s.id} sticker={s} liked={liked.has(s.id)} />
      ))}
    </div>
  )
}

/* ---------------------------------------------------------------- report */

export function ReportDialog({ onSend, onClose }: { onSend: (reason: string) => void; onClose: () => void }) {
  const t = useT(communityText).report
  const [reason, setReason] = useState(t.reasons[0])
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="w-full max-w-sm rounded-[28px] bg-stone-50 p-6 dark:bg-stone-950" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display mb-4 text-[24px] font-extrabold tracking-[-0.03em]">{t.title}</h2>
        <div className="space-y-2">
          {t.reasons.map((r) => (
            <label key={r} className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm dark:bg-stone-900">
              <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} />
              {r}
            </label>
          ))}
        </div>
        <div className="mt-5 flex gap-2">
          <button className="btn-ghost flex-1" onClick={onClose}>
            {t.cancel}
          </button>
          <button className="btn-primary flex-1" onClick={() => onSend(reason)}>
            {t.send}
          </button>
        </div>
      </div>
    </div>
  )
}
