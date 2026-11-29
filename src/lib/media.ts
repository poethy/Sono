import type { AudioClip, Source } from '../state/project'

export const MAX_INPUT_BYTES = 200 * 1024 * 1024

/** Error message thrown when a file can't be loaded at all; the UI translates it. */
export const READ_FAILED = 'read-failed'

function once<T extends Event>(el: EventTarget, ok: string, fail = 'error'): Promise<T> {
  return new Promise((resolve, reject) => {
    const onOk = (e: Event) => {
      cleanup()
      resolve(e as T)
    }
    const onFail = () => {
      cleanup()
      reject(new Error(READ_FAILED))
    }
    const cleanup = () => {
      el.removeEventListener(ok, onOk)
      el.removeEventListener(fail, onFail)
    }
    el.addEventListener(ok, onOk)
    el.addEventListener(fail, onFail)
  })
}

/** Error message thrown when the browser can't decode a video; the UI translates it. */
export const UNSUPPORTED_VIDEO = 'unsupported-video'

export async function loadSource(file: File): Promise<Source> {
  const url = URL.createObjectURL(file)
  try {
    if (file.type.startsWith('image/')) {
      const img = new Image()
      img.src = url
      await img.decode()
      return { kind: 'image', file, url, width: img.naturalWidth, height: img.naturalHeight, duration: 0, hasAudio: false }
    }
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.src = url
    await once(video, 'loadedmetadata')
    if (!video.videoWidth) throw new Error(UNSUPPORTED_VIDEO)
    return {
      kind: 'video',
      file,
      url,
      width: video.videoWidth,
      height: video.videoHeight,
      duration: video.duration,
      hasAudio: null,
    }
  } catch (e) {
    URL.revokeObjectURL(url)
    throw e
  }
}

export async function loadAudioClip(blob: Blob, name: string, knownDuration?: number): Promise<AudioClip> {
  const url = URL.createObjectURL(blob)
  let duration = knownDuration ?? 0
  if (!knownDuration) {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.src = url
    try {
      await once(audio, 'loadedmetadata')
      duration = audio.duration
    } catch (e) {
      URL.revokeObjectURL(url)
      throw e
    }
  }
  if (!Number.isFinite(duration) || duration <= 0) duration = knownDuration ?? 5
  return { blob, name, url, duration }
}

/** Grabs `count` evenly spaced frames from a video as small data URLs. */
export async function videoThumbnails(url: string, duration: number, count: number, height = 56): Promise<string[]> {
  const video = document.createElement('video')
  video.muted = true
  video.preload = 'auto'
  video.src = url
  await once(video, 'loadeddata')
  const w = Math.round((video.videoWidth / video.videoHeight) * height)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  const out: string[] = []
  for (let i = 0; i < count; i++) {
    video.currentTime = Math.min(duration - 0.05, ((i + 0.5) / count) * duration)
    await once(video, 'seeked')
    ctx.drawImage(video, 0, 0, w, height)
    out.push(canvas.toDataURL('image/jpeg', 0.6))
  }
  video.removeAttribute('src')
  video.load()
  return out
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export const formatSeconds = (s: number) => `${s.toFixed(1)} s`

/** Peak amplitudes (0..1) of an audio blob, for drawing a waveform. Empty if decoding fails. */
export async function audioPeaks(blob: Blob, buckets = 120): Promise<number[]> {
  try {
    const ctx = new AudioContext()
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer())
    void ctx.close()
    const data = buf.getChannelData(0)
    const size = Math.floor(data.length / buckets) || 1
    const peaks: number[] = []
    let max = 0
    for (let i = 0; i < buckets; i++) {
      let peak = 0
      for (let j = i * size; j < Math.min(data.length, (i + 1) * size); j += 16) {
        const v = Math.abs(data[j])
        if (v > peak) peak = v
      }
      peaks.push(peak)
      if (peak > max) max = peak
    }
    return max ? peaks.map((v) => v / max) : peaks
  } catch {
    return []
  }
}
