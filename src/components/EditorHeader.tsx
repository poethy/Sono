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
    <header className="px-3 pt-3 md:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full bg-white/70 py-2 pr-5 pl-4 ring-1 ring-stone-900/10 backdrop-blur dark:bg-stone-900/80 dark:ring-white/10">
        <button onClick={onHome} className="font-display flex items-center gap-2 text-[19px] font-extrabold tracking-[-0.03em]">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          sono
        </button>
        <ol className="hidden items-center gap-2 text-sm sm:flex">
          {STEP_LABELS.map((label, i) => (
            <li key={label} className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                  i <= stepIndex ? 'bg-ink text-volt dark:bg-volt dark:text-ink' : 'bg-stone-200 text-stone-500 dark:bg-stone-800'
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
