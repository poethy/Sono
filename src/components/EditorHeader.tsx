export type Engine = 'loading' | 'ready' | 'error'

export const STEP_LABELS = ['Subir', 'Editar', 'Descargar']

interface Props {
  stepIndex: number
  engine: Engine
  onHome?: () => void
}

/** Top bar of the editor (/crear). Also drawn inside the landing's window during the intro animation. */
export function EditorHeader({ stepIndex, engine, onHome }: Props) {
  return (
    <header className="border-b border-stone-200 bg-white/80 backdrop-blur dark:border-stone-800 dark:bg-stone-950/80">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <button onClick={onHome} className="flex items-center gap-2 font-bold tracking-tight">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          Sono
        </button>
        <ol className="hidden items-center gap-2 text-sm sm:flex">
          {STEP_LABELS.map((label, i) => (
            <li key={label} className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  i <= stepIndex ? 'bg-brand-600 text-white' : 'bg-stone-200 text-stone-500 dark:bg-stone-800'
                }`}
              >
                {i + 1}
              </span>
              <span className={i === stepIndex ? 'font-semibold' : 'text-stone-500'}>{label}</span>
              {i < STEP_LABELS.length - 1 && <span className="mx-1 h-px w-6 bg-stone-300 dark:bg-stone-700" />}
            </li>
          ))}
        </ol>
        <span
          className={`text-xs ${engine === 'error' ? 'text-red-600' : 'text-stone-400'}`}
          title="El motor de video (ffmpeg) se descarga una vez y queda en caché"
        >
          {engine === 'loading' ? 'Cargando motor…' : engine === 'ready' ? '● Motor listo' : 'Error al cargar el motor'}
        </span>
      </div>
    </header>
  )
}
