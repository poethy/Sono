import { useEffect, useState } from 'react'

/**
 * Light/dark theme. The resolved theme lives on <html data-theme>, which drives Tailwind's `dark:`
 * variant (see index.css). With no saved choice it follows the system; once the user toggles,
 * the choice is remembered. index.html sets the attribute before first paint to avoid a flash.
 */
export type Theme = 'light' | 'dark'

const KEY = 'sono-theme'
const systemQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

function saved(): Theme | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'light' || v === 'dark' ? v : null
  } catch {
    return null
  }
}

const resolve = (): Theme => saved() ?? (systemQuery().matches ? 'dark' : 'light')

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme
}

export function useTheme() {
  const [theme, setThemeState] = useState<Theme>(resolve)

  // Follow the system while the user hasn't picked a theme.
  useEffect(() => {
    const mq = systemQuery()
    const onChange = () => {
      if (saved()) return
      const next = resolve()
      apply(next)
      setThemeState(next)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const setTheme = (next: Theme) => {
    try {
      localStorage.setItem(KEY, next)
    } catch {
      // Private mode or blocked storage: the toggle still works for this visit.
    }
    apply(next)
    setThemeState(next)
  }

  return { theme, toggle: () => setTheme(theme === 'dark' ? 'light' : 'dark') }
}
