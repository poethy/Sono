import { useEffect, useMemo, useRef, useState } from 'react'
import { useT } from '../i18n'
import { editorText } from '../i18n/editor'
import { ExportError, exportSticker, type ExportResult, type ExportStage } from '../lib/exporters'
import { MAX_WEBP_BYTES } from '../lib/ffmpegArgs'
import { formatBytes } from '../lib/media'
import type { Project } from '../state/project'

interface Props {
  project: Project
  onBack: () => void
  onRestart: () => void
}

type State =
  | { status: 'working'; progress: number; stage: ExportStage | 'loading' }
  | { status: 'done'; result: ExportResult }
  | { status: 'error'; error: unknown }

function canShareFile(file: File) {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/** iPhone/iPad, including iPadOS which reports itself as a Mac. */
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const isAndroid = () => /Android/i.test(navigator.userAgent)

type Platform = 'ios-share' | 'ios' | 'android' | 'desktop'

/**
 * Where a downloaded MP4 ends up decides how we tell people to get it into the gallery, which is
 * where WhatsApp's "Create sticker" picks it from:
 * - iPhone: a download goes to the Files app, not Photos. The share sheet's "Save Video" puts it
 *   in Photos directly, so that becomes the main button when sharing files is supported.
 * - Android: downloads land in the Downloads folder, which gallery apps already show.
 */
function detectPlatform(file: File): Platform {
  if (isIOS()) return canShareFile(file) ? 'ios-share' : 'ios'
  if (isAndroid()) return 'android'
  return 'desktop'
}

export function ExportPanel({ project, onBack, onRestart }: Props) {
  const t = useT(editorText).export
  const [state, setState] = useState<State>({ status: 'working', progress: 0, stage: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const started = useRef(-1)

  useEffect(() => {
    if (started.current === attempt) return // StrictMode runs effects twice in dev
    started.current = attempt
    setState({ status: 'working', progress: 0, stage: 'loading' })
    exportSticker(project, (progress, stage) => setState({ status: 'working', progress, stage }))
      .then((result) => setState({ status: 'done', result }))
      .catch((e: unknown) => {
        console.error(e)
        setState({ status: 'error', error: e })
      })
  }, [attempt, project])

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <button className="btn-ghost" onClick={onBack} disabled={state.status === 'working'}>
          {t.back}
        </button>
        <button className="text-sm font-medium text-stone-500 hover:underline" onClick={onRestart} disabled={state.status === 'working'}>
          {t.restart}
        </button>
      </div>

      {state.status === 'working' && (
        <div className="card py-10 text-center">
          <div className="text-lg font-semibold">{t.stages[state.stage]}</div>
          <div className="mx-auto mt-4 h-2 max-w-md overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <div className="h-full bg-brand-500 transition-[width]" style={{ width: `${Math.round(state.progress * 100)}%` }} />
          </div>
          <p className="mt-3 text-sm text-stone-500">
            {Math.round(state.progress * 100)}% · {t.slowNote}
          </p>
        </div>
      )}

      {state.status === 'error' && (
        <div className="card text-center">
          <div className="font-semibold text-red-600">{t.failedTitle}</div>
          <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-stone-100 p-3 text-left text-xs whitespace-pre-wrap dark:bg-stone-800">
            {state.error instanceof ExportError
              ? `${t.failed[state.error.code]}${state.error.log ? '\n' + state.error.log : ''}`
              : state.error instanceof Error
                ? state.error.message
                : String(state.error)}
          </pre>
          <button className="btn-primary mt-4" onClick={() => setAttempt((n) => n + 1)}>
            {t.retry}
          </button>
        </div>
      )}

      {state.status === 'done' && <Results result={state.result} />}
    </div>
  )
}

function Results({ result }: { result: ExportResult }) {
  const t = useT(editorText).export
  const [urls, setUrls] = useState<{ mp4: string; webp: string } | null>(null)
  useEffect(() => {
    const next = { mp4: URL.createObjectURL(result.mp4), webp: URL.createObjectURL(result.webp) }
    setUrls(next)
    return () => {
      URL.revokeObjectURL(next.mp4)
      URL.revokeObjectURL(next.webp)
    }
  }, [result])
  const mp4Url = urls?.mp4
  const webpUrl = urls?.webp
  const mp4File = useMemo(() => new File([result.mp4], t.mp4FileName, { type: 'video/mp4' }), [result.mp4, t.mp4FileName])
  const webpFile = useMemo(() => new File([result.webp], 'sticker.webp', { type: 'image/webp' }), [result.webp])

  const share = (file: File) => navigator.share({ files: [file] }).catch(() => undefined)
  const platform = useMemo(() => detectPlatform(mp4File), [mp4File])

  return (
    <div>
      <h1 className="font-display mb-5 text-[34px] leading-[0.95] font-extrabold tracking-[-0.04em] sm:text-[48px]">
        {t.readyBefore}
        <span className="rounded-[0.15em] bg-volt px-[0.1em] text-ink">{t.readyWord}</span>
      </h1>
      {/* On phones the WhatsApp steps come right after the MP4, which is what most people need; the WebP goes last. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card order-1">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-semibold">{t.videoTitle}</h2>
            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">{t.forWhatsApp}</span>
          </div>
          <p className="mb-3 text-xs text-stone-500">MP4 · 512×512 · {formatBytes(result.mp4.size)}</p>
          <video src={mp4Url} controls loop playsInline className="aspect-square w-full rounded-xl bg-black" />
          {platform === 'ios-share' ? (
            <div className="mt-3">
              <button className="btn-primary w-full py-3" onClick={() => share(mp4File)}>
                {t.saveToPhone}
              </button>
              <a className="mt-2 block text-center text-sm text-stone-500 hover:underline" href={mp4Url} download={mp4File.name}>
                {t.orDownload}
              </a>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <a className="btn-primary flex-1" href={mp4Url} download={mp4File.name}>
                {t.downloadMp4}
              </a>
              {canShareFile(mp4File) && (
                <button className="btn-ghost" onClick={() => share(mp4File)}>
                  {t.share}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="card order-3 sm:order-2">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-semibold">{t.webpTitle}</h2>
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
              {t.silent}
            </span>
          </div>
          <p className="mb-3 text-xs text-stone-500">
            {t.webpAnimated} · 512×512 · {formatBytes(result.webp.size)}
            {result.webpOverLimit && (
              <span className="text-amber-600">{t.overLimit(formatBytes(MAX_WEBP_BYTES))}</span>
            )}
          </p>
          <div className="checker flex aspect-square w-full items-center justify-center rounded-xl">
            <img src={webpUrl} alt={t.webpTitle} className="h-full w-full object-contain" />
          </div>
          <div className="mt-3 flex gap-2">
            <a className="btn-ghost flex-1" href={webpUrl} download={webpFile.name}>
              {t.downloadWebp}
            </a>
            {canShareFile(webpFile) && (
              <button className="btn-ghost" onClick={() => share(webpFile)}>
                {t.share}
              </button>
            )}
          </div>
        </div>

      <div className="card order-2 sm:order-3 sm:col-span-2">
        <h2 className="font-semibold">{t.howTo}</h2>
        <ol className="mt-3 space-y-2 text-sm text-stone-700 dark:text-stone-300">
          {[t.firstStep[platform], ...t.steps].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-volt dark:bg-volt dark:text-ink">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-2xl bg-stone-100 p-3.5 text-xs leading-relaxed text-stone-700 dark:bg-stone-800 dark:text-stone-300">
          {t.betaNote}
        </p>
      </div>
      </div>
    </div>
  )
}
