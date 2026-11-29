import { LangToggle, useT } from '../i18n'
import { editorText } from '../i18n/editor'
import { useTheme } from '../lib/theme'
import { communityText } from '../i18n/community'
import { Link } from '../lib/router'

export type Engine = 'loading' | 'ready' | 'error'

interface Props {
  stepIndex: number
  engine: Engine
  onHome?: () => void
}

/** Top bar of the editor (/crear). Also drawn inside the landing's window during the intro animation. */
export function EditorHeader({ stepIndex, engine, onHome }: Props) {
  const t = useT(editorText).header
  const explore = useT(communityText).nav.explore
  return (
    <header className="px-3 pt-3 md:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full bg-white/70 py-2 pr-2 pl-4 ring-1 ring-stone-900/10 backdrop-blur dark:bg-stone-900/80 dark:ring-white/10">
        <button onClick={onHome} className="font-display flex items-center gap-2 text-[19px] font-extrabold tracking-[-0.03em]">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          sono
        </button>
        <ol className="hidden items-center gap-2 text-sm sm:flex">
          {t.steps.map((label, i) => (
            <li key={label} className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  i <= stepIndex ? 'bg-ink text-volt dark:bg-volt dark:text-ink' : 'bg-stone-200 text-stone-500 dark:bg-stone-800'
                }`}
              >
                {i + 1}
              </span>
              <span className={i === stepIndex ? 'font-semibold' : 'text-stone-500'}>{label}</span>
              {i < t.steps.length - 1 && <span className="mx-1 h-px w-6 bg-stone-300 dark:bg-stone-700" />}
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-2 sm:gap-3">
          {/* The engine status gives way to the switches on the narrowest phones; errors always show. */}
          <span
            className={`text-xs ${engine === 'error' ? 'text-red-600' : 'hidden text-stone-400 min-[360px]:inline'}`}
            title={t.engineTitle}
          >
            {engine === 'loading' ? t.engineLoading : engine === 'ready' ? t.engineReady : t.engineError}
          </span>
          <Link to="/explorar" className="hidden rounded-full px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100 md:block dark:text-stone-300 dark:hover:bg-stone-800">
            {explore}
          </Link>
          <LangToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}

export function ThemeToggle() {
  const t = useT(editorText).header
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  const label = dark ? t.toLight : t.toDark
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className="flex h-9 w-9 items-center justify-center rounded-full bg-stone-100 text-stone-700 transition hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
    >
      {dark ? (
        // sun: shown in dark mode, switches to light
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
        </svg>
      ) : (
        // moon: shown in light mode, switches to dark
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  )
}
