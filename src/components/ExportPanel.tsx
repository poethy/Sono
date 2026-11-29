import { useEffect, useMemo, useRef, useState } from 'react'
import { exportSticker, type ExportResult } from '../lib/exporters'
import { MAX_WEBP_BYTES } from '../lib/ffmpegArgs'
import { formatBytes } from '../lib/media'
import type { Project } from '../state/project'

interface Props {
  project: Project
  onBack: () => void
  onRestart: () => void
}

type State =
  | { status: 'working'; progress: number; stage: string }
  | { status: 'done'; result: ExportResult }
  | { status: 'error'; message: string }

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

const FIRST_STEP: Record<Platform, string> = {
  'ios-share': 'Toca «Guardar en el teléfono» y elige «Guardar video»: queda en tu app Fotos.',
  ios: 'Descarga el MP4. Ábrelo en la app Archivos (carpeta Descargas), toca compartir y elige «Guardar video» para pasarlo a Fotos.',
  android: 'Descarga el MP4: queda en la carpeta Descargas y aparece en tu galería.',
  desktop: 'Descarga el MP4 y pásalo a la galería de tu teléfono (o abre Sono desde el teléfono y créalo ahí).',
}

export function ExportPanel({ project, onBack, onRestart }: Props) {
  const [state, setState] = useState<State>({ status: 'working', progress: 0, stage: 'Cargando el motor de video…' })
  const [attempt, setAttempt] = useState(0)
  const started = useRef(-1)

  useEffect(() => {
    if (started.current === attempt) return // StrictMode runs effects twice in dev
    started.current = attempt
    setState({ status: 'working', progress: 0, stage: 'Cargando el motor de video…' })
    exportSticker(project, (progress, stage) => setState({ status: 'working', progress, stage }))
      .then((result) => setState({ status: 'done', result }))
      .catch((e: unknown) => {
        console.error(e)
        setState({ status: 'error', message: e instanceof Error ? e.message : String(e) })
      })
  }, [attempt, project])

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <button className="btn-ghost" onClick={onBack} disabled={state.status === 'working'}>
          ← Volver a editar
        </button>
        <button className="text-sm font-medium text-stone-500 hover:underline" onClick={onRestart} disabled={state.status === 'working'}>
          Empezar otro
        </button>
      </div>

      {state.status === 'working' && (
        <div className="card py-10 text-center">
          <div className="text-lg font-semibold">{state.stage}</div>
          <div className="mx-auto mt-4 h-2 max-w-md overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
            <div className="h-full bg-brand-500 transition-[width]" style={{ width: `${Math.round(state.progress * 100)}%` }} />
          </div>
          <p className="mt-3 text-sm text-stone-500">
            {Math.round(state.progress * 100)}% · Se procesa en tu dispositivo; puede tardar un poco en teléfonos.
          </p>
        </div>
      )}

      {state.status === 'error' && (
        <div className="card text-center">
          <div className="font-semibold text-red-600">No se pudo crear el sticker</div>
          <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-stone-100 p-3 text-left text-xs whitespace-pre-wrap dark:bg-stone-800">
            {state.message}
          </pre>
          <button className="btn-primary mt-4" onClick={() => setAttempt((n) => n + 1)}>
            Reintentar
          </button>
        </div>
      )}

      {state.status === 'done' && <Results result={state.result} />}
    </div>
  )
}

function Results({ result }: { result: ExportResult }) {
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
  const mp4File = useMemo(() => new File([result.mp4], 'sticker-con-sonido.mp4', { type: 'video/mp4' }), [result.mp4])
  const webpFile = useMemo(() => new File([result.webp], 'sticker.webp', { type: 'image/webp' }), [result.webp])

  const share = (file: File) => navigator.share({ files: [file] }).catch(() => undefined)
  const platform = useMemo(() => detectPlatform(mp4File), [mp4File])

  return (
    <div>
      <h1 className="font-display mb-5 text-[34px] leading-[0.95] font-extrabold tracking-[-0.04em] sm:text-[48px]">
        Tu sticker está <span className="rounded-[0.15em] bg-volt px-[0.1em] text-ink">listo.</span>
      </h1>
      {/* On phones the WhatsApp steps come right after the MP4, which is what most people need; the WebP goes last. */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card order-1">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-semibold">Video con sonido</h2>
            <span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">Para WhatsApp</span>
          </div>
          <p className="mb-3 text-xs text-stone-500">MP4 · 512×512 · {formatBytes(result.mp4.size)}</p>
          <video src={mp4Url} controls loop playsInline className="aspect-square w-full rounded-xl bg-black" />
          {platform === 'ios-share' ? (
            <div className="mt-3">
              <button className="btn-primary w-full py-3" onClick={() => share(mp4File)}>
                Guardar en el teléfono
              </button>
              <a className="mt-2 block text-center text-sm text-stone-500 hover:underline" href={mp4Url} download={mp4File.name}>
                o descargar el archivo
              </a>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <a className="btn-primary flex-1" href={mp4Url} download={mp4File.name}>
                Descargar MP4
              </a>
              {canShareFile(mp4File) && (
                <button className="btn-ghost" onClick={() => share(mp4File)}>
                  Compartir
                </button>
              )}
            </div>
          )}
        </div>

        <div className="card order-3 sm:order-2">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="font-semibold">Sticker WebP</h2>
            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
              Sin sonido
            </span>
          </div>
          <p className="mb-3 text-xs text-stone-500">
            WebP animado · 512×512 · {formatBytes(result.webp.size)}
            {result.webpOverLimit && (
              <span className="text-amber-600"> · supera los {formatBytes(MAX_WEBP_BYTES)} que acepta WhatsApp</span>
            )}
          </p>
          <div className="checker flex aspect-square w-full items-center justify-center rounded-xl">
            <img src={webpUrl} alt="Sticker WebP" className="h-full w-full object-contain" />
          </div>
          <div className="mt-3 flex gap-2">
            <a className="btn-ghost flex-1" href={webpUrl} download={webpFile.name}>
              Descargar WebP
            </a>
            {canShareFile(webpFile) && (
              <button className="btn-ghost" onClick={() => share(webpFile)}>
                Compartir
              </button>
            )}
          </div>
        </div>

      <div className="card order-2 sm:order-3 sm:col-span-2">
        <h2 className="font-semibold">Cómo convertirlo en sticker con sonido</h2>
        <ol className="mt-3 space-y-2 text-sm text-stone-700 dark:text-stone-300">
          {[
            FIRST_STEP[platform],
            'En WhatsApp, abre un chat y toca el icono de stickers.',
            'Toca «Crear sticker» y elige el video que guardaste.',
            'Mantén el sonido original (icono de audio arriba) y guarda el sticker.',
          ].map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-volt dark:bg-volt dark:text-ink">
                {i + 1}
              </span>
              {t}
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-2xl bg-stone-100 p-3.5 text-xs leading-relaxed text-stone-700 dark:bg-stone-800 dark:text-stone-300">
          Los stickers con sonido se están activando poco a poco en WhatsApp (versiones beta de finales de 2026). Si aún no ves
          la opción de audio al crear un sticker, actualiza la app o espera a que llegue a tu cuenta. El WebP sirve para packs de
          stickers clásicos y no lleva sonido.
        </p>
      </div>
      </div>
    </div>
  )
}
