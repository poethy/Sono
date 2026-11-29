import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react'
import { createElement } from 'react'

/**
 * Tiny client-side router (no dependency). Routes are matched by `matchRoute`; `navigate` pushes
 * history and notifies `usePath` listeners. Vercel rewrites every path to index.html.
 */
export type Route =
  | { name: 'landing' }
  | { name: 'editor' }
  | { name: 'explore' }
  | { name: 'sticker'; id: string }
  | { name: 'profile'; username: string }
  | { name: 'me' }
  | { name: 'admin' }
  | { name: 'authCallback' }
  | { name: 'privacy' }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function matchRoute(pathname: string): Route {
  const parts = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  const [a, b] = parts
  if (!a) return { name: 'landing' }
  if (a === 'crear' || a === 'create') return { name: 'editor' }
  if ((a === 'explorar' || a === 'explore') && !b) return { name: 'explore' }
  if (a === 's' && b && UUID.test(b)) return { name: 'sticker', id: b.toLowerCase() }
  if (a === 'u' && b) return { name: 'profile', username: b.toLowerCase() }
  if (a === 'perfil' || a === 'me') return { name: 'me' }
  if (a === 'admin') return { name: 'admin' }
  if (a === 'auth' && b === 'callback') return { name: 'authCallback' }
  if (a === 'privacidad' || a === 'privacy') return { name: 'privacy' }
  return { name: 'landing' }
}

const EVENT = 'sono:navigate'

export function navigate(to: string, { replace = false } = {}) {
  if (to !== window.location.pathname + window.location.search) {
    if (replace) window.history.replaceState(null, '', to)
    else window.history.pushState(null, '', to)
  }
  window.dispatchEvent(new Event(EVENT))
  window.scrollTo(0, 0)
}

export function usePath() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const update = () => setPath(window.location.pathname)
    window.addEventListener('popstate', update)
    window.addEventListener(EVENT, update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener(EVENT, update)
    }
  }, [])
  return path
}

/** An <a> that navigates client-side (still a real link: middle-click, copy link, etc. work). */
export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || rest.target === '_blank') return
    e.preventDefault()
    navigate(to)
  }
  return createElement('a', { ...rest, href: to, onClick: handle })
}
