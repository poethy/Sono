import { useEffect, useRef, useState, type Dispatch } from 'react'
import { MAX_SECONDS, MIN_SECONDS, type AudioMode } from '../lib/ffmpegArgs'
import { audioPeaks, formatSeconds, loadAudioClip } from '../lib/media'
import { canRecord, startRecording, type RecorderHandle } from '../lib/recorder'
import { audioOffsetFor, stickerDuration, type Action, type Project } from '../state/project'
import { RangeSlider } from './RangeSlider'

interface Props {
  project: Project
  dispatch: Dispatch<Action>
}

const MAX_RECORDING = 15

/**
 * Audio files only, with explicit extensions. Mixing in video/* makes Android open the photo
 * picker (videos only, no Downloads or Music folders) and the extensions stop iOS Files from
 * greying out MP3s, so audio from another video gets its own picker below.
 */
const AUDIO_ACCEPT = 'audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.amr'

export function AudioPanel({ project, dispatch }: Props) {
  const src = project.source!
  const isImage = src.kind === 'image'
  const fileInput = useRef<HTMLInputElement>(null)
  const videoInput = useRef<HTMLInputElement>(null)
  const recorder = useRef<RecorderHandle | null>(null)
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [peaks, setPeaks] = useState<number[]>([])

  const audio = project.audio
  useEffect(() => {
    setPeaks([])
    // ~8 bars per second so the zoomed-in track (see RangeSlider) still shows detail on long songs.
    if (audio) audioPeaks(audio.blob, Math.round(Math.min(2400, Math.max(120, audio.duration * 8)))).then(setPeaks)
  }, [audio])

  useEffect(() => () => recorder.current?.cancel(), [])

  useEffect(() => {
    if (!recording) return
    const t0 = performance.now()
    const id = setInterval(() => {
      const s = (performance.now() - t0) / 1000
      setElapsed(s)
      if (s >= MAX_RECORDING) void stop()
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording])

  const start = async () => {
    setError(null)
    try {
      recorder.current = await startRecording()
      setElapsed(0)
      setRecording(true)
    } catch {
      setError('No se pudo usar el micrófono. Revisa los permisos del navegador.')
    }
  }

  const stop = async () => {
    const r = recorder.current
    if (!r) return
    recorder.current = null
    setRecording(false)
    const rec = await r.stop()
    const clip = await loadAudioClip(rec.blob, 'grabacion', rec.duration)
    dispatch({ type: 'audio', clip })
  }

  const onPicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    void pickFile(e.target.files?.[0])
    e.target.value = ''
  }

  const pickFile = async (file?: File) => {
    if (!file) return
    setError(null)
    try {
      dispatch({ type: 'audio', clip: await loadAudioClip(file, file.name) })
    } catch {
      setError('No se pudo leer ese audio. Prueba con MP3, M4A, WAV u OGG.')
    }
  }

  const modes: [AudioMode, string, boolean][] = [
    ['original', 'Del video', !isImage && src.hasAudio !== false],
    ['replace', isImage ? 'Agregar audio' : 'Otro audio', true],
    ['mute', 'Sin sonido', true],
  ]
  const visibleModes = modes.filter(([m]) => !(isImage && m === 'original'))
  const dur = stickerDuration(project)
  const hasSound = project.audioMode !== 'mute' && (project.audioMode === 'original' ? src.hasAudio !== false : !!audio)

  return (
    <div className="card">
      <h2 className="mb-3 font-semibold">Sonido</h2>
      <div
        className="grid gap-1 rounded-xl bg-stone-100 p-1 text-sm dark:bg-stone-800"
        style={{ gridTemplateColumns: `repeat(${visibleModes.length}, minmax(0, 1fr))` }}
        role="radiogroup"
      >
        {visibleModes.map(([m, label, enabled]) => (
          <button
            key={m}
            role="radio"
            aria-checked={project.audioMode === m}
            disabled={!enabled}
            onClick={() => dispatch({ type: 'audioMode', mode: m })}
            className={`rounded-lg px-2 py-1.5 font-medium transition disabled:opacity-40 ${
              project.audioMode === m ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {!isImage && src.hasAudio === null && <p className="mt-2 text-xs text-stone-400">Analizando el audio del video…</p>}
      {!isImage && src.hasAudio === false && (
        <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">Este video no tiene sonido. Agrégale un audio o una grabación.</p>
      )}

      {project.audioMode === 'replace' && (
        <div className="mt-4 space-y-3">
          {!audio && !recording && (
            <div className="grid grid-cols-2 gap-2">
              <button className="btn-ghost" onClick={() => fileInput.current?.click()}>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M9 18V5l12-2v13" />
                  <circle cx="6" cy="18" r="3" />
                  <circle cx="18" cy="16" r="3" />
                </svg>
                Subir audio
              </button>
              <button className="btn-ghost" onClick={start} disabled={!canRecord()}>
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="9" y="2" width="6" height="12" rx="3" />
                  <path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
                </svg>
                Grabar
              </button>
              <button
                className="col-span-2 text-center text-xs text-stone-500 underline-offset-2 hover:underline"
                onClick={() => videoInput.current?.click()}
              >
                o usa el sonido de otro video
              </button>
            </div>
          )}
          {recording && (
            <div className="flex items-center justify-between rounded-xl bg-red-50 p-3 dark:bg-red-950">
              <span className="flex items-center gap-2 text-sm font-medium text-red-700 dark:text-red-300">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
                Grabando {formatSeconds(elapsed)} / {MAX_RECORDING} s
              </span>
              <button className="btn bg-red-600 py-1.5 text-white hover:bg-red-700" onClick={stop}>
                Detener
              </button>
            </div>
          )}
          {audio && (
            <>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-stone-100 px-3 py-2 text-sm dark:bg-stone-800">
                <span className="truncate">
                  🎵 {audio.name} · {formatSeconds(audio.duration)}
                </span>
                <button className="text-xs font-semibold text-brand-700 hover:underline dark:text-brand-500" onClick={() => dispatch({ type: 'audio', clip: null })}>
                  Cambiar
                </button>
              </div>
              {isImage ? (
                <RangeSlider
                  label="Parte del audio a usar"
                  total={audio.duration}
                  start={project.trimStart}
                  end={project.trimEnd}
                  min={Math.min(MIN_SECONDS, audio.duration)}
                  max={MAX_SECONDS}
                  peaks={peaks}
                  onChange={(s, e) => dispatch({ type: 'trim', start: s, end: e })}
                />
              ) : audio.duration > dur + 0.05 ? (
                <RangeSlider
                  label="Arrastra para elegir la parte del audio"
                  total={audio.duration}
                  start={audioOffsetFor(project)}
                  end={audioOffsetFor(project) + dur}
                  min={dur}
                  max={dur}
                  peaks={peaks}
                  onChange={(s) => dispatch({ type: 'audioOffset', offset: s })}
                />
              ) : (
                <p className="text-xs text-stone-500">El audio dura menos que el fragmento del video; se usará completo.</p>
              )}
            </>
          )}
          <input ref={fileInput} type="file" accept={AUDIO_ACCEPT} className="hidden" onChange={onPicked} />
          <input ref={videoInput} type="file" accept="video/*" className="hidden" onChange={onPicked} />
        </div>
      )}

      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

      <div className={`mt-4 space-y-3 ${hasSound ? '' : 'pointer-events-none opacity-40'}`}>
        <label className="flex items-center gap-3 text-sm">
          <span className="w-16 text-stone-500">Volumen</span>
          <input
            type="range"
            min={0}
            max={2}
            step={0.05}
            value={project.volume}
            onChange={(e) => dispatch({ type: 'volume', volume: Number(e.target.value) })}
            className="flex-1"
          />
          <span className="w-12 text-right tabular-nums">{Math.round(project.volume * 100)}%</span>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={project.fadeOut}
            onChange={(e) => dispatch({ type: 'fadeOut', fadeOut: e.target.checked })}
            className="h-4 w-4 accent-brand-600"
          />
          Desvanecer el sonido al final
        </label>
      </div>
    </div>
  )
}
