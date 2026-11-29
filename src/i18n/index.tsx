import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

/**
 * Tiny i18n: Spanish and English. Each area keeps its own texts as `{ es, en }` (see landing.ts,
 * editor.ts) where `en` is typed as `typeof es`, so a missing translation is a type error.
 * Components read their texts with `useT(dict)`.
 *
 * The language is the saved choice, else the browser's (Spanish for any `es-*`, English otherwise).
 */
export type Lang = 'es' | 'en'

const KEY = 'sono-lang'

const TITLES: Record<Lang, { title: string; description: string }> = {
  es: {
    title: 'Sono · Stickers con sonido',
    description: 'Crea stickers con sonido para WhatsApp desde un video o una imagen con audio. Todo en tu navegador.',
  },
  en: {
    title: 'Sono · Stickers with sound',
    description: 'Make WhatsApp stickers with sound from a video, or an image plus audio. All in your browser.',
  },
}

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'es' || saved === 'en') return saved
  } catch {
    // storage blocked: fall back to the browser language
  }
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language]
  return langs.some((l) => l?.toLowerCase().startsWith('es')) ? 'es' : 'en'
}

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'es', setLang: () => undefined })

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = TITLES[lang].title
    document.querySelector('meta[name="description"]')?.setAttribute('content', TITLES[lang].description)
  }, [lang])

  const setLang = (l: Lang) => {
    try {
      localStorage.setItem(KEY, l)
    } catch {
      // the switch still works for this visit
    }
    setLangState(l)
  }

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)

/** The texts of `dict` in the current language. */
export function useT<T>(dict: { es: T; en: T }): T {
  return dict[useLang().lang]
}

/**
 * "ES | EN" switch. `light` keeps it in light colours whatever the theme (the landing's nav is
 * always cream); otherwise it follows the editor's light/dark theme.
 */
export function LangToggle({ light = false }: { light?: boolean }) {
  const { lang, setLang } = useLang()
  const dark = (cls: string) => (light ? '' : cls)
  return (
    <div
      role="group"
      aria-label={lang === 'es' ? 'Idioma' : 'Language'}
      className={`flex items-center rounded-full bg-stone-100 p-0.5 text-[12px] font-semibold ${dark('dark:bg-stone-800')}`}
    >
      {(['es', 'en'] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          lang={l}
          title={l === 'es' ? 'Español' : 'English'}
          className={`rounded-full px-2.5 py-1.5 uppercase transition ${
            lang === l
              ? `bg-ink text-paper ${dark('dark:bg-volt dark:text-ink')}`
              : `text-stone-500 hover:text-stone-800 ${dark('dark:hover:text-stone-200')}`
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  )
}
