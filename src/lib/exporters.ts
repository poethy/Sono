import { audioOffsetFor, type Project } from '../state/project'
import {
  MAX_WEBP_BYTES,
  WEBP_LADDER,
  buildMp4Args,
  buildWebpArgs,
  extensionFor,
  logHasAudio,
  type RenderOptions,
} from './ffmpegArgs'
import { readOutput, removeFiles, runFFmpeg, writeInput } from './ffmpeg'

/** Length used when a still image has no audio to set the duration. */
const SILENT_IMAGE_SECONDS = 3

export interface ExportResult {
  mp4: Blob
  webp: Blob
  webpOverLimit: boolean
}

/** Export stages, as keys the UI translates. */
export type ExportStage = 'preparing' | 'mp4' | 'webp' | 'webpShrink' | 'done'
export type ProgressFn = (fraction: number, stage: ExportStage) => void

/** A failed export: `code` is translated by the UI, `log` is ffmpeg's raw output. */
export class ExportError extends Error {
  code: 'noFile' | 'mp4' | 'webp'
  log: string
  constructor(code: ExportError['code'], log = '') {
    super(log ? `${code}
${log}` : code)
    this.code = code
    this.log = log
  }
}

/** Detects whether a video file has an audio stream. */
export async function probeHasAudio(file: File): Promise<boolean> {
  const name = `probe.${extensionFor(file.name, file.type)}`
  await writeInput(name, file)
  try {
    const { log } = await runFFmpeg(['-hide_banner', '-i', name])
    return logHasAudio(log)
  } finally {
    await removeFiles(name)
  }
}

function toOptions(p: Project, input: string, audioInput?: string): RenderOptions {
  const src = p.source!
  const isImage = src.kind === 'image'
  const imageHasAudio = isImage && p.audioMode === 'replace' && !!p.audio
  return {
    kind: src.kind,
    input,
    audioInput,
    start: isImage ? 0 : p.trimStart,
    duration: isImage && !imageHasAudio ? SILENT_IMAGE_SECONDS : Math.max(0.3, p.trimEnd - p.trimStart),
    crop: p.crop,
    fit: p.fit,
    padColor: p.padColor,
    audioMode: p.audioMode,
    audioOffset: isImage ? p.trimStart : audioOffsetFor(p),
    volume: p.volume,
    fadeOut: p.fadeOut,
    sourceHasAudio: src.hasAudio ?? false,
  }
}

export async function exportSticker(p: Project, onProgress: ProgressFn): Promise<ExportResult> {
  if (!p.source) throw new ExportError('noFile')
  const input = `in.${extensionFor(p.source.file.name, p.source.file.type)}`
  const audioInput =
    p.audioMode === 'replace' && p.audio ? `aud.${extensionFor(p.audio.name, p.audio.blob.type)}` : undefined

  onProgress(0, 'preparing')
  await writeInput(input, p.source.file)
  if (audioInput && p.audio) await writeInput(audioInput, p.audio.blob)

  const opts = toOptions(p, input, audioInput)
  const files = [input, 'out.mp4', 'out.webp', ...(audioInput ? [audioInput] : [])]
  try {
    onProgress(0.02, 'mp4')
    const mp4Run = await runFFmpeg(buildMp4Args(opts, 'out.mp4'), (t) =>
      onProgress(0.02 + 0.58 * Math.min(1, t / opts.duration), 'mp4'),
    )
    if (mp4Run.code !== 0) throw new ExportError('mp4', mp4Run.log.slice(-800))
    const mp4 = new Blob([await readOutput('out.mp4')], { type: 'video/mp4' })

    let webp: Blob | null = null
    for (let i = 0; i < WEBP_LADDER.length; i++) {
      const base = 0.6 + (0.4 * i) / WEBP_LADDER.length
      const span = 0.4 / WEBP_LADDER.length
      const stage: ExportStage = i === 0 ? 'webp' : 'webpShrink'
      onProgress(base, stage)
      const run = await runFFmpeg(buildWebpArgs(opts, 'out.webp', WEBP_LADDER[i]), (t) =>
        onProgress(base + span * Math.min(1, t / opts.duration), stage),
      )
      if (run.code !== 0) throw new ExportError('webp', run.log.slice(-800))
      webp = new Blob([await readOutput('out.webp')], { type: 'image/webp' })
      if (webp.size <= MAX_WEBP_BYTES) break
    }
    onProgress(1, 'done')
    return { mp4, webp: webp!, webpOverLimit: webp!.size > MAX_WEBP_BYTES }
  } finally {
    await removeFiles(...files)
  }
}
