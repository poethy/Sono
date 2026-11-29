import { useState, type Dispatch } from 'react'
import Cropper from 'react-easy-crop'
import type { Action, Project } from '../state/project'

interface Props {
  project: Project
  dispatch: Dispatch<Action>
}

export function CropEditor({ project, dispatch }: Props) {
  const src = project.source!
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)

  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">Encuadre</h2>
        <div className="flex rounded-xl bg-stone-100 p-1 text-sm dark:bg-stone-800" role="radiogroup">
          {(
            [
              ['crop', 'Recortar'],
              ['pad', 'Ajustar con bordes'],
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

      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-stone-900">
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
          <span className="w-12 text-stone-500">Zoom</span>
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
          <span className="text-stone-500">Color de borde (MP4)</span>
          <input
            type="color"
            value={project.padColor}
            onChange={(e) => dispatch({ type: 'padColor', color: e.target.value })}
            className="h-8 w-12 cursor-pointer rounded border border-stone-300"
          />
          <span className="text-xs text-stone-400">El WebP usa bordes transparentes.</span>
        </label>
      )}
      <p className="mt-2 text-xs text-stone-400">
        <span className="pointer-coarse:hidden">Arrastra para mover el cuadro y usa el zoom o la rueda del ratón para acercar.</span>
        <span className="hidden pointer-coarse:inline">Arrastra para mover el cuadro y pellizca o usa el zoom para acercar.</span>
      </p>
    </div>
  )
}
