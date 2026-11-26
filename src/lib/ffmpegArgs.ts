// Pure builders for ffmpeg command lines. No browser APIs here so they can be unit tested.

export const STICKER_SIZE = 512
/** WhatsApp keeps only ~5 s of a video's audio when it turns it into a sound sticker. */
export const MAX_SECONDS = 5
export const MIN_SECONDS = 0.5
/** WhatsApp limit for animated WebP stickers. */
export const MAX_WEBP_BYTES = 500 * 1024

export type FitMode = 'crop' | 'pad'
export type AudioMode = 'original' | 'replace' | 'mute'

export interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

export interface RenderOptions {
  kind: 'video' | 'image'
  /** Virtual FS name of the main input (video or image). */
  input: string
  /** Virtual FS name of the replacement audio, when audioMode is 'replace'. */
  audioInput?: string
  /** Start of the video selection (ignored for images). */
  start: number
  /** Length of the sticker in seconds. */
  duration: number
  /** Source-pixel crop rect, used when fit is 'crop'. */
  crop: CropRect | null
  fit: FitMode
  /** Hex colour like #ffffff used for the padding in MP4 output. */
  padColor: string
  audioMode: AudioMode
  /** Where to start reading the replacement audio. */
  audioOffset: number
  /** 1 = unchanged. */
  volume: number
  fadeOut: boolean
  /** Whether the source video actually has an audio stream. */
  sourceHasAudio: boolean
}

const fmt = (n: number) => String(Math.round(n * 1000) / 1000)

/** Video filter chain that turns the source into a 512×512 square. */
export function videoFilter(o: RenderOptions, fps: number, transparentPad: boolean): string {
  const parts: string[] = []
  if (o.fit === 'crop' && o.crop) {
    const w = Math.max(2, Math.round(o.crop.width))
    const h = Math.max(2, Math.round(o.crop.height))
    const x = Math.max(0, Math.round(o.crop.x))
    const y = Math.max(0, Math.round(o.crop.y))
    parts.push(`crop=${w}:${h}:${x}:${y}`)
    parts.push(`scale=${STICKER_SIZE}:${STICKER_SIZE}:flags=lanczos`)
  } else if (o.fit === 'crop') {
    // No explicit rect: centre crop to a square.
    parts.push(`crop='min(iw,ih)':'min(iw,ih)'`)
    parts.push(`scale=${STICKER_SIZE}:${STICKER_SIZE}:flags=lanczos`)
  } else {
    parts.push(
      `scale=${STICKER_SIZE}:${STICKER_SIZE}:force_original_aspect_ratio=decrease:flags=lanczos`,
    )
    if (transparentPad) {
      parts.push('format=rgba')
      parts.push(`pad=${STICKER_SIZE}:${STICKER_SIZE}:(ow-iw)/2:(oh-ih)/2:color=black@0`)
    } else {
      const color = '0x' + o.padColor.replace('#', '')
      parts.push(`pad=${STICKER_SIZE}:${STICKER_SIZE}:(ow-iw)/2:(oh-ih)/2:color=${color}`)
    }
  }
  parts.push(`fps=${fps}`)
  return parts.join(',')
}

/** Audio filter chain (volume and optional fade-out) or null when there is nothing to do. */
export function audioFilter(o: RenderOptions): string | null {
  const parts: string[] = []
  if (Math.abs(o.volume - 1) > 0.001) parts.push(`volume=${fmt(o.volume)}`)
  if (o.fadeOut) {
    const d = Math.min(0.6, o.duration / 3)
    parts.push(`afade=t=out:st=${fmt(Math.max(0, o.duration - d))}:d=${fmt(d)}`)
  }
  return parts.length ? parts.join(',') : null
}

/** Which audio stream ends up in the MP4, if any. */
export function audioSource(o: RenderOptions): 'source' | 'replacement' | null {
  if (o.audioMode === 'mute') return null
  if (o.audioMode === 'replace') return o.audioInput ? 'replacement' : null
  if (o.kind === 'video' && o.sourceHasAudio) return 'source'
  return null
}

function mainInputArgs(o: RenderOptions, fps: number): string[] {
  if (o.kind === 'image') {
    return ['-loop', '1', '-framerate', String(fps), '-t', fmt(o.duration), '-i', o.input]
  }
  return ['-ss', fmt(o.start), '-t', fmt(o.duration), '-i', o.input]
}

export function buildMp4Args(o: RenderOptions, output: string): string[] {
  const fps = o.kind === 'image' ? 15 : 30
  const args = ['-y', ...mainInputArgs(o, fps)]
  const src = audioSource(o)
  if (src === 'replacement') {
    args.push('-ss', fmt(o.audioOffset), '-t', fmt(o.duration), '-i', o.audioInput!)
  }

  const graph = [`[0:v]${videoFilter(o, fps, false)}[v]`]
  let audioLabel: string | null = null
  if (src) {
    const inLabel = src === 'replacement' ? '[1:a:0]' : '[0:a:0]'
    const af = audioFilter(o)
    if (af) {
      graph.push(`${inLabel}${af}[a]`)
      audioLabel = '[a]'
    } else {
      audioLabel = src === 'replacement' ? '1:a:0' : '0:a:0'
    }
  }

  args.push('-filter_complex', graph.join(';'), '-map', '[v]')
  if (audioLabel) {
    args.push('-map', audioLabel, '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-ar', '44100')
  } else {
    args.push('-an')
  }
  args.push(
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '26',
    '-pix_fmt', 'yuv420p',
    '-t', fmt(o.duration),
    '-movflags', '+faststart',
    output,
  )
  return args
}

export interface WebpSettings {
  quality: number
  fps: number
}

/** Retry ladder used to get the animated WebP under MAX_WEBP_BYTES. */
export const WEBP_LADDER: WebpSettings[] = [
  { quality: 75, fps: 15 },
  { quality: 60, fps: 15 },
  { quality: 45, fps: 12 },
  { quality: 30, fps: 10 },
  { quality: 20, fps: 8 },
]

export function buildWebpArgs(o: RenderOptions, output: string, s: WebpSettings): string[] {
  const args = ['-y', ...mainInputArgs(o, s.fps)]
  args.push('-vf', videoFilter(o, s.fps, true))
  if (o.kind === 'image') args.push('-frames:v', '1')
  args.push(
    '-c:v', 'libwebp',
    '-lossless', '0',
    '-q:v', String(s.quality),
    '-compression_level', '4',
    '-loop', '0',
    '-an',
    output,
  )
  return args
}

/** File extension for a blob, preferring the file name, then the MIME type. */
export function extensionFor(name: string | undefined, mime: string): string {
  const fromName = name?.match(/\.([a-z0-9]{2,5})$/i)?.[1]
  if (fromName) return fromName.toLowerCase()
  const m = mime.toLowerCase()
  if (m.includes('webm')) return 'webm'
  if (m.includes('ogg')) return 'ogg'
  if (m.includes('mp4') || m.includes('aac') || m.includes('m4a')) return m.startsWith('video') ? 'mp4' : 'm4a'
  if (m.includes('mpeg')) return 'mp3'
  if (m.includes('wav')) return 'wav'
  if (m.includes('quicktime')) return 'mov'
  if (m.includes('png')) return 'png'
  if (m.includes('jpeg')) return 'jpg'
  if (m.includes('gif')) return 'gif'
  if (m.includes('webp')) return 'webp'
  return 'bin'
}

/** Parses `Stream #0:1...: Audio:` lines from an ffmpeg `-i` log. */
export function logHasAudio(log: string): boolean {
  return /Stream #\d+:\d+.*: Audio:/.test(log)
}

/** Parses the last `time=HH:MM:SS.xx` in an ffmpeg progress line, in seconds. */
export function parseTime(line: string): number | null {
  const m = line.match(/time=\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  if (!m) return null
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}
