import { useEffect, useRef, useState, type Dispatch, type RefObject } from 'react'
import Cropper from 'react-easy-crop'
import { useT } from '../i18n'
import { editorText } from '../i18n/editor'
import type { Action, Project } from '../state/project'

interface Props {
  project: Project
  dispatch: Dispatch<Action>
}

/**
 * Makes the video inside `box` play only the chosen clip, in a loop, so the framing view follows
 * the trim live. Moving the start jumps there; moving only the end replays its last moments so
 * you can see where it cuts.
 */
function useClipLoop(box: RefObject<HTMLDivElement | null>, start: number, end: number, active: boolean, remountKey: string) {
  const prev = useRef({ start, end })

  // Seek when the clip changes.
  useEffect(() => {
    const video = box.current?.querySelector('video')
    if (!active || !video || end <= start) return
    const p = prev.current
    const target = start !== p.start || end === p.end ? start : Math.max(start, end - 0.4)
    prev.current = { start, end }
    const seek = () => {
      video.currentTime = target
      void video.play().catch(() => undefined)
    }
    if (video.readyState >= 1) seek()
    else video.addEventListener('loadedmetadata', seek, { once: true })
  }, [box, start, end, active, remountKey])

  // Keep playback inside the clip. Checked every frame: timeupdate fires too rarely for a 1–5 s loop.
  useEffect(() => {
    if (!active) return
    let frame = 0
    const tick = () => {
      const video = box.current?.querySelector('video')
      if (video && end > start && (video.currentTime >= end || video.currentTime < start - 0.05)) video.currentTime = start
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [box, start, end, active, remountKey])
}

export function CropEditor({ project, dispatch }: Props) {
  const src = project.source!
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const t = useT(editorText).crop
  const box = useRef<HTMLDivElement>(null)
  useClipLoop(box, project.trimStart, project.trimEnd, src.kind === 'video', project.fit)

  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">{t.title}</h2>
        <div className="flex rounded-xl bg-stone-100 p-1 text-sm dark:bg-stone-800" role="radiogroup">
          {(
            [
              ['crop', t.crop],
              ['pad', t.pad],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              role="radio"
              aria-checked={project.fit === v}
              onClick={() => dispatch({ type: 'fit', fit: v })}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                project.fit === v ? 'bg-white shadow-sm dark:bg-stone-700' : 'text-stone-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div ref={box} className="relative aspect-square w-full overflow-hidden rounded-xl bg-stone-900">
        {project.fit === 'crop' ? (
          <Cropper
            {...(src.kind === 'video' ? { video: src.url } : { image: src.url })}
            crop={crop}
            zoom={zoom}
            maxZoom={4}
            aspect={1}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            // Fires on every move, so the preview follows the drag/zoom live.
            onCropAreaChange={(_, px) => dispatch({ type: 'crop', crop: px })}
            onCropComplete={(_, px) => dispatch({ type: 'crop', crop: px })}
            // Only read when the media loads, so this restores the saved position and zoom
            // when coming back from the export step or from "fit" mode.
            initialCroppedAreaPixels={project.crop ?? undefined}
            objectFit="contain"
            showGrid
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center" style={{ backgroundColor: project.padColor }}>
            {src.kind === 'video' ? (
              <video src={src.url} className="relative max-h-full max-w-full" muted autoPlay loop playsInline />
            ) : (
              <img src={src.url} alt="" className="relative max-h-full max-w-full" />
            )}
          </div>
        )}
      </div>

      {project.fit === 'crop' ? (
        <label className="mt-3 flex items-center gap-3 text-sm">
          <span className="w-12 text-stone-500">{t.zoom}</span>
          <input
            type="range"
            min={1}
            max={4}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1"
          />
        </label>
      ) : (
        <label className="mt-3 flex items-center gap-3 text-sm">
          <span className="text-stone-500">{t.padColor}</span>
          <input
            type="color"
            value={project.padColor}
            onChange={(e) => dispatch({ type: 'padColor', color: e.target.value })}
            className="h-8 w-12 cursor-pointer rounded border border-stone-300"
          />
          <span className="text-xs text-stone-400">{t.webpTransparent}</span>
        </label>
      )}
      <p className="mt-2 text-xs text-stone-400">
        <span className="pointer-coarse:hidden">{t.hintMouse}</span>
        <span className="hidden pointer-coarse:inline">{t.hintTouch}</span>
      </p>
    </div>
  )
}
