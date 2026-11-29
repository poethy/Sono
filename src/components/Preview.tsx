import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { editorText } from '../i18n/editor'
import { audioOffsetFor, stickerDuration, type Project } from '../state/project'

const SIZE = 220

/** Shows roughly what the sticker will look like and plays the selection in a loop with the chosen audio. */
export function Preview({ project }: { project: Project }) {
  const src = project.source!
  const videoRef = useRef<HTMLVideoElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const latest = useRef(project)
  latest.current = project
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const t = useT(editorText).preview

  const isImage = src.kind === 'image'
  const hasReplacement = project.audioMode === 'replace' && !!project.audio
  const duration = isImage && !hasReplacement ? 3 : stickerDuration(project)

  // Show the first frame of the selection while paused.
  useEffect(() => {
    if (!playing && videoRef.current) videoRef.current.currentTime = project.trimStart
  }, [project.trimStart, playing])

  /** Set while playing: jumps back to the start of the selection. */
  const restartRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (!playing) return
    let raf = 0
    let t0 = 0
    let lastProgress = -1

    const usesReplacement = (p: Project) => p.audioMode === 'replace' && !!p.audio

    const restart = () => {
      const p = latest.current
      // Elements are read each time: the <audio> appears or changes when an audio clip is picked mid-playback.
      const v = videoRef.current
      const a = audioRef.current
      if (v) {
        v.currentTime = p.trimStart
        void v.play().catch(() => undefined)
      }
      if (a) {
        if (usesReplacement(p)) {
          a.currentTime = p.source!.kind === 'image' ? p.trimStart : audioOffsetFor(p)
          void a.play().catch(() => undefined)
        } else {
          a.pause()
        }
      }
      t0 = performance.now()
    }
    restartRef.current = restart

    /**
     * Position inside the selection, taken from the media element itself rather than a wall clock,
     * so a slow seek never makes the loop restart before the video has actually moved.
     */
    const elapsedOf = (p: Project) => {
      const v = videoRef.current
      const a = audioRef.current
      if (p.source!.kind === 'video' && v) return v.currentTime - p.trimStart
      if (a && usesReplacement(p)) return a.currentTime - p.trimStart
      return (performance.now() - t0) / 1000
    }

    const tick = () => {
      const p = latest.current
      const v = videoRef.current
      const a = audioRef.current
      const dur = p.source!.kind === 'image' && !usesReplacement(p) ? 3 : stickerDuration(p)
      const elapsed = elapsedOf(p)
      const seeking = !!(v?.seeking || a?.seeking)
      // Restart at the end of the selection, or right away when the playhead falls outside it
      // because the user moved the fragment.
      if (!seeking && (elapsed >= dur || elapsed < -0.25 || v?.ended)) restart()

      // Volume and fade are applied live so slider changes are heard immediately.
      const clamped = Math.min(dur, Math.max(0, elapsed))
      const fadeLen = Math.min(0.6, dur / 3)
      const fade = p.fadeOut && clamped > dur - fadeLen ? Math.max(0, (dur - clamped) / fadeLen) : 1
      const vol = Math.min(1, p.volume) * fade
      if (v) {
        v.muted = p.audioMode !== 'original'
        v.volume = vol
      }
      if (a) {
        a.muted = !usesReplacement(p)
        a.volume = vol
      }
      // Only re-render when the bar visibly moves.
      const progress = Math.round((clamped / dur) * 200) / 200
      if (progress !== lastProgress) {
        lastProgress = progress
        setProgress(progress)
      }
      raf = requestAnimationFrame(tick)
    }

    restart()
    raf = requestAnimationFrame(tick)
    return () => {
      restartRef.current = null
      cancelAnimationFrame(raf)
      videoRef.current?.pause()
      audioRef.current?.pause()
      setProgress(0)
    }
  }, [playing])

  // When the fragment or the audio changes during playback, start the loop over from the new start
  // (debounced, so dragging a handle doesn't restart on every pixel).
  const settingsKey = [
    project.trimStart,
    project.trimEnd,
    audioOffsetFor(project),
    project.audioMode,
    project.audio?.url ?? '',
  ].join('|')
  const lastKey = useRef(settingsKey)
  useEffect(() => {
    if (!playing || lastKey.current === settingsKey) {
      lastKey.current = settingsKey
      return
    }
    lastKey.current = settingsKey
    const id = setTimeout(() => restartRef.current?.(), 150)
    return () => clearTimeout(id)
  }, [settingsKey, playing])

  // Position the media so that only the crop rect is visible.
  let mediaStyle: React.CSSProperties
  const crop = project.crop
  if (project.fit === 'crop' && crop) {
    const scale = SIZE / crop.width
    mediaStyle = {
      position: 'absolute',
      width: src.width * scale,
      height: src.height * scale,
      maxWidth: 'none',
      left: -crop.x * scale,
      top: -crop.y * scale,
    }
  } else if (project.fit === 'crop') {
    mediaStyle = { width: '100%', height: '100%', objectFit: 'cover' }
  } else {
    mediaStyle = { width: '100%', height: '100%', objectFit: 'contain' }
  }

  return (
    <div className="card">
      <h2 className="mb-3 font-semibold">{t.title}</h2>
      <div className="flex justify-center rounded-xl bg-[#e9e3d8] p-5 dark:bg-[#1b2a26]">
        <button
          type="button"
          onClick={() => setPlaying((x) => !x)}
          className="group relative overflow-hidden rounded-lg"
          style={{ width: SIZE, height: SIZE, backgroundColor: project.fit === 'pad' ? project.padColor : 'transparent' }}
          aria-label={playing ? t.pause : t.play}
        >
          {isImage ? (
            <img src={src.url} alt="" style={mediaStyle} draggable={false} />
          ) : (
            <video ref={videoRef} src={src.url} style={mediaStyle} playsInline muted preload="auto" />
          )}
          {!playing && (
            <span className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-90 transition group-hover:bg-black/30">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 shadow-lg">
                <svg className="ml-1 h-6 w-6 text-stone-900" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </span>
          )}
          <span className="absolute right-2 bottom-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-medium text-white">
            {project.audioMode === 'mute' ? '🔇' : '🔊'} {duration.toFixed(1)} s
          </span>
        </button>
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
        <div className="h-full bg-brand-500" style={{ width: `${progress * 100}%` }} />
      </div>
      {project.audio && <audio ref={audioRef} src={project.audio.url} preload="auto" />}
    </div>
  )
}
