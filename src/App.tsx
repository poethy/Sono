import { useEffect, useReducer, useState } from 'react'
import { AudioPanel } from './components/AudioPanel'
import { CropEditor } from './components/CropEditor'
import { EditorHeader, type Engine } from './components/EditorHeader'
import { ExportPanel } from './components/ExportPanel'
import { Preview } from './components/Preview'
import { TrimTimeline } from './components/TrimTimeline'
import { Uploader } from './components/Uploader'
import { useT } from './i18n'
import { editorText } from './i18n/editor'
import { Link } from './lib/router'
import { legalText } from './i18n/legal'
import { AUTHOR_NAME, AUTHOR_URL, REPO_URL } from './lib/credits'
import { probeHasAudio } from './lib/exporters'
import { loadFFmpeg } from './lib/ffmpeg'
import { READ_FAILED, UNSUPPORTED_VIDEO, loadSource } from './lib/media'
import { exportBlocker, initialProject, reducer } from './state/project'

type Step = 'upload' | 'edit' | 'export'
const STEPS: Step[] = ['upload', 'edit', 'export']

export default function App({ onHome }: { onHome: () => void }) {
  const [project, dispatch] = useReducer(reducer, initialProject)
  const [step, setStep] = useState<Step>('upload')
  const [engine, setEngine] = useState<Engine>('loading')
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [reading, setReading] = useState(false)
  const t = useT(editorText).app
  const privacy = useT(legalText).title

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
      setUploadError(e instanceof Error ? (e.message === UNSUPPORTED_VIDEO ? t.unsupportedVideo : e.message === READ_FAILED ? t.openFailed : e.message) : t.openFailed)
    } finally {
      setReading(false)
    }
  }

  const restart = () => {
    dispatch({ type: 'reset' })
    setStep('upload')
  }

  const blocker = exportBlocker(project)
  const stepIndex = STEPS.indexOf(step)

  return (
    <div className={`min-h-screen ${step === 'edit' ? 'pb-32 lg:pb-0' : ''}`}>
      <EditorHeader
        stepIndex={stepIndex}
        engine={engine}
        onHome={() => {
          restart()
          onHome()
        }}
      />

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
              {/* On phones the action bar sticks to the bottom so "Crear sticker" is always in reach. */}
              <div className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-stone-50/90 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] backdrop-blur-lg lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none dark:border-stone-800 dark:bg-stone-950/90 lg:dark:bg-transparent">
                <button className="btn-primary w-full py-3.5 text-base" disabled={!!blocker || engine === 'error'} onClick={() => setStep('export')}>
                  {t.create}
                </button>
                {blocker && <p className="mt-2 text-center text-xs text-stone-500">{t.blockers[blocker]}</p>}
                {engine === 'error' && (
                  <p className="mt-2 text-center text-xs text-red-600">{t.engineFailed}</p>
                )}
                <button className="mt-2 w-full text-center text-sm text-stone-500 hover:underline lg:mt-3" onClick={restart}>
                  {t.otherFile}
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
        {t.footer}
        <br />
        {t.madeBy}{' '}
        <a href={AUTHOR_URL} target="_blank" rel="noopener" className="font-medium text-stone-600 underline-offset-2 hover:underline dark:text-stone-300">
          {AUTHOR_NAME}
        </a>{' '}
        ·{' '}
        <a href={REPO_URL} target="_blank" rel="noopener" className="font-medium text-stone-600 underline-offset-2 hover:underline dark:text-stone-300">
          {t.openSource}
        </a>{' '}
        ·{' '}
        <Link to="/privacidad" className="font-medium text-stone-600 underline-offset-2 hover:underline dark:text-stone-300">
          {privacy}
        </Link>
      </footer>
    </div>
  )
}
