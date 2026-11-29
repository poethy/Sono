import type { Session } from '@supabase/supabase-js'
import { createContext, useCallback, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useT } from '../i18n'
import { communityText } from '../i18n/community'
import { navigate } from '../lib/router'
import { getProfile } from './api'
import { supabase, type Profile } from './supabase'

interface AuthState {
  session: Session | null
  profile: Profile | null
  /** True until the stored session has been read. */
  loading: boolean
  openSignIn: () => void
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState>({
  session: null,
  profile: null,
  loading: false,
  openSignIn: () => undefined,
  refreshProfile: async () => undefined,
  signOut: async () => undefined,
})

export const useAuth = () => useContext(AuthContext)

const CALLBACK_PATH = '/auth/callback'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(!!supabase)
  const [dialog, setDialog] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    // Also fires when another tab (the sign-in popup or a magic link) signs in.
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      if (s) setDialog(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  const refreshProfile = useCallback(async () => {
    setProfile(userId ? await getProfile(userId) : null)
  }, [userId])

  useEffect(() => {
    void refreshProfile().catch(() => setProfile(null))
  }, [refreshProfile])

  const signOut = async () => {
    await supabase?.auth.signOut()
    setProfile(null)
  }

  return (
    <AuthContext.Provider value={{ session, profile, loading, openSignIn: () => setDialog(true), refreshProfile, signOut }}>
      {children}
      {dialog && <SignInDialog onClose={() => setDialog(false)} />}
    </AuthContext.Provider>
  )
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" />
    </svg>
  )
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
      <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  )
}

/**
 * Sign-in options. OAuth opens in a popup so the page underneath (for example the editor with a
 * freshly made sticker) keeps its state; if the popup is blocked it falls back to a redirect.
 * The magic link also opens in its own tab, and this tab picks the session up automatically.
 */
export function SignInDialog({ onClose }: { onClose: () => void }) {
  const t = useT(communityText).signIn
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const oauth = async (provider: 'google' | 'github') => {
    if (!supabase) return
    setState('idle')
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: window.location.origin + CALLBACK_PATH, skipBrowserRedirect: true },
    })
    if (error || !data.url) return setState('error')
    const w = 480
    const h = 640
    const popup = window.open(data.url, 'sono-auth', `width=${w},height=${h},left=${(screen.width - w) / 2},top=${(screen.height - h) / 2}`)
    if (!popup) {
      // Popup blocked: do a normal redirect that comes back to this page.
      const back = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.href } })
      if (back.error) setState('error')
    }
  }

  const sendLink = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase || !email.trim()) return
    setState('sending')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin + CALLBACK_PATH },
    })
    setState(error ? 'error' : 'sent')
  }

  const providerBtn =
    'flex w-full items-center justify-center gap-3 rounded-full border border-stone-300 bg-white py-3 text-[15px] font-semibold text-stone-900 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800'

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-3 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-title"
        className="w-full max-w-sm rounded-[28px] bg-stone-50 p-6 text-stone-900 shadow-2xl dark:bg-stone-950 dark:text-stone-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="signin-title" className="font-display text-[28px] leading-none font-extrabold tracking-[-0.03em]">
              {t.title}
            </h2>
            <p className="mt-2 text-sm text-stone-500">{t.sub}</p>
          </div>
          <button onClick={onClose} aria-label={t.close} className="-mt-1 -mr-1 rounded-full p-2 text-stone-500 hover:bg-stone-200 dark:hover:bg-stone-800">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="space-y-2.5">
          <button className={providerBtn} onClick={() => void oauth('google')}>
            <GoogleIcon />
            {t.google}
          </button>
          <button className={providerBtn} onClick={() => void oauth('github')}>
            <GitHubMark />
            {t.github}
          </button>
        </div>

        <div className="my-5 flex items-center gap-3 text-xs text-stone-500">
          <span className="h-px flex-1 bg-stone-300 dark:bg-stone-700" />
          {t.or}
          <span className="h-px flex-1 bg-stone-300 dark:bg-stone-700" />
        </div>

        {state === 'sent' ? (
          <p className="rounded-2xl bg-brand-50 p-4 text-sm text-stone-800 dark:bg-stone-900 dark:text-stone-200">{t.sent(email.trim())}</p>
        ) : (
          <form onSubmit={sendLink} className="space-y-2.5">
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.emailPlaceholder}
              className="w-full rounded-full border border-stone-300 bg-white px-5 py-3 text-[15px] outline-none focus:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-volt"
            />
            <button type="submit" className="btn-primary w-full py-3 text-[15px]" disabled={state === 'sending'}>
              {state === 'sending' ? t.sending : t.sendLink}
            </button>
          </form>
        )}
        {state === 'error' && <p className="mt-3 text-sm text-red-600">{t.error}</p>}
        <p className="mt-5 text-center text-xs text-stone-500">{t.note}</p>
      </div>
    </div>
  )
}

/** Landing spot for OAuth popups and magic links: finishes sign-in, then closes or goes home. */
export function AuthCallback() {
  const t = useT(communityText).signIn
  const { session } = useAuth()
  useEffect(() => {
    if (!session) return
    if (window.opener) window.close()
    else navigate('/explorar', { replace: true })
  }, [session])
  return (
    <div className="flex min-h-screen items-center justify-center p-6 text-center text-stone-600 dark:text-stone-300">
      {session ? t.callbackDone : t.callbackWorking}
    </div>
  )
}
