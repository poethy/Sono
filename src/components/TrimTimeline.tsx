import { useEffect, useState, type Dispatch } from 'react'
import { useT } from '../i18n'
import { editorText } from '../i18n/editor'
import { MAX_SECONDS, MIN_SECONDS } from '../lib/ffmpegArgs'
import { videoThumbnails } from '../lib/media'
import type { Action, Project } from '../state/project'
import { RangeSlider } from './RangeSlider'

interface Props {
  project: Project
  dispatch: Dispatch<Action>
}

/** Picks which part of the video becomes the sticker. */
export function TrimTimeline({ project, dispatch }: Props) {
  const src = project.source!
  const [thumbs, setThumbs] = useState<string[]>([])
  const text = useT(editorText).trim

  useEffect(() => {
    let alive = true
    setThumbs([])
    videoThumbnails(src.url, src.duration, 10)
      .then((t) => alive && setThumbs(t))
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [src.url, src.duration])

  const tooLong = src.duration > MAX_SECONDS

  return (
    <div className="card">
      <h2 className="mb-3 font-semibold">{text.title}</h2>
      <RangeSlider
        label={text.label}
        total={src.duration}
        start={project.trimStart}
        end={project.trimEnd}
        min={Math.min(MIN_SECONDS, src.duration)}
        max={MAX_SECONDS}
        thumbnails={thumbs}
        onChange={(start, end) => dispatch({ type: 'trim', start, end })}
      />
      {tooLong && (
        <p className="mt-2 text-xs text-stone-500">
          {text.tooLong(MAX_SECONDS)}
        </p>
      )}
    </div>
  )
}
