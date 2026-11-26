import { useEffect, useReducer, useState } from 'react'
import { AudioPanel } from './components/AudioPanel'
import { CropEditor } from './components/CropEditor'
import { ExportPanel } from './components/ExportPanel'
import { Preview } from './components/Preview'
import { TrimTimeline } from './components/TrimTimeline'
import { Uploader } from './components/Uploader'
import { probeHasAudio } from './lib/exporters'
import { loadFFmpeg } from './lib/ffmpeg'
import { loadSource } from './lib/media'
import { exportBlocker, initialProject, reducer } from './state/project'

type Step = 'upload' | 'edit' | 'export'
type Engine = 'loading' | 'ready' | 'error'

const STEPS: [Step, string][] = [
  ['upload', 'Subir'],
  ['edit', 'Editar'],
  ['export', 'Descargar'],
]

export default function App({ onHome }: { onHome: () => void }) {
  const [project, dispatch] = useReducer(reducer, initialProject)
  const [step, setStep] = useState<Step>('upload')
  const [engine, setEngine] = useState<Engine>('loading')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)

  useEffect(() => {
    loadFFmpeg()
      .then(() => setEngine('ready'))
      .catch((e) => {
        console.error(e)
        setEngine('error')
      })
  }, [])

  const onFile = async (file: File) => {
    setReading(true)
    setUploadError(null)
    try {
      const source = await loadSource(file)
      dispatch({ type: 'setSource', source })
      setStep('edit')
      if (source.kind === 'video') {
        probeHasAudio(file)
          .then((hasAudio) => dispatch({ type: 'sourceAudioProbed', hasAudio }))
          .catch(() => dispatch({ type: 'sourceAudioProbed', hasAudio: true }))
      }
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : 'No se pudo abrir el archivo.')
    } finally {
      setReading(false)
    }
  }

  const restart = () => {
    dispatch({ type: 'reset' })
    setStep('upload')
  }

  const blocker = exportBlocker(project)
  const stepIndex = STEPS.findIndex(([s]) => s === step)

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white/80 backdrop-blur dark:border-stone-800 dark:bg-stone-950/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <button
            onClick={() => {
              restart()
              onHome()
            }}
            className="flex items-center gap-2 font-bold tracking-tight"
          >
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            Sono
          </button>
          <ol className="hidden items-center gap-2 text-sm sm:flex">
            {STEPS.map(([s, label], i) => (
              <li key={s} className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    i <= stepIndex ? 'bg-brand-600 text-white' : 'bg-stone-200 text-stone-500 dark:bg-stone-800'
                  }`}
                >
                  {i + 1}
                </span>
                <span className={i === stepIndex ? 'font-semibold' : 'text-stone-500'}>{label}</span>
                {i < STEPS.length - 1 && <span className="mx-1 h-px w-6 bg-stone-300 dark:bg-stone-700" />}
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

      <main className="mx-auto max-w-6xl px-4 py-8">
        {step === 'upload' && <Uploader onFile={onFile} error={uploadError} busy={reading} />}

        {step === 'edit' && project.source && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-6">
              <CropEditor project={project} dispatch={dispatch} />
              {project.source.kind === 'video' && <TrimTimeline project={project} dispatch={dispatch} />}
            </div>
            <div className="space-y-6">
              <Preview project={project} />
              <AudioPanel project={project} dispatch={dispatch} />
              <div>
                <button className="btn-primary w-full py-3.5 text-base" disabled={!!blocker || engine === 'error'} onClick={() => setStep('export')}>
                  Crear sticker
                </button>
                {blocker && <p className="mt-2 text-center text-xs text-stone-500">{blocker}</p>}
                {engine === 'error' && (
                  <p className="mt-2 text-center text-xs text-red-600">No se pudo cargar el motor de video. Recarga la página.</p>
                )}
                <button className="mt-3 w-full text-center text-sm text-stone-500 hover:underline" onClick={restart}>
                  Usar otro archivo
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 'export' && project.source && (
          <ExportPanel project={project} onBack={() => setStep('edit')} onRestart={restart} />
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-8 text-center text-xs text-stone-400">
        Sono no está afiliado a WhatsApp ni a Meta. Tus archivos nunca salen de tu dispositivo.
      </footer>
    </div>
  )
}
