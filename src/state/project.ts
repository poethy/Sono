import { MAX_SECONDS, type AudioMode, type CropRect, type FitMode } from '../lib/ffmpegArgs'

export interface Source {
  kind: 'video' | 'image'
  file: File
  url: string
  width: number
  height: number
  /** Seconds; 0 for images. */
  duration: number
  /** null while still probing. */
  hasAudio: boolean | null
}

export interface AudioClip {
  blob: Blob
  name: string
  url: string
  duration: number
}

export interface Project {
  source: Source | null
  /** For videos: selection inside the video. For images: selection inside the audio clip. */
  trimStart: number
  trimEnd: number
  crop: CropRect | null
  fit: FitMode
  padColor: string
  audioMode: AudioMode
  audio: AudioClip | null
  /** For videos with replacement audio: where the audio starts. */
  audioOffset: number
  volume: number
  fadeOut: boolean
}

export const initialProject: Project = {
  source: null,
  trimStart: 0,
  trimEnd: 0,
  crop: null,
  fit: 'crop',
  padColor: '#ffffff',
  audioMode: 'original',
  audio: null,
  audioOffset: 0,
  volume: 1,
  fadeOut: false,
}

export type Action =
  | { type: 'setSource'; source: Source }
  | { type: 'sourceAudioProbed'; hasAudio: boolean }
  | { type: 'reset' }
  | { type: 'trim'; start: number; end: number }
  | { type: 'crop'; crop: CropRect }
  | { type: 'fit'; fit: FitMode }
  | { type: 'padColor'; color: string }
  | { type: 'audioMode'; mode: AudioMode }
  | { type: 'audio'; clip: AudioClip | null }
  | { type: 'audioOffset'; offset: number }
  | { type: 'volume'; volume: number }
  | { type: 'fadeOut'; fadeOut: boolean }

const revoke = (url?: string) => url && URL.revokeObjectURL(url)

export function reducer(p: Project, a: Action): Project {
  switch (a.type) {
    case 'setSource': {
      revoke(p.source?.url)
      revoke(p.audio?.url)
      const isImage = a.source.kind === 'image'
      return {
        ...initialProject,
        source: a.source,
        trimStart: 0,
        trimEnd: isImage ? 0 : Math.min(a.source.duration, MAX_SECONDS),
        audioMode: isImage ? 'replace' : 'original',
      }
    }
    case 'sourceAudioProbed': {
      if (!p.source) return p
      const source = { ...p.source, hasAudio: a.hasAudio }
      const audioMode = !a.hasAudio && p.audioMode === 'original' ? 'replace' : p.audioMode
      return { ...p, source, audioMode }
    }
    case 'reset':
      revoke(p.source?.url)
      revoke(p.audio?.url)
      return initialProject
    case 'trim':
      return { ...p, trimStart: a.start, trimEnd: a.end }
    case 'crop':
      return { ...p, crop: a.crop }
    case 'fit':
      return { ...p, fit: a.fit }
    case 'padColor':
      return { ...p, padColor: a.color }
    case 'audioMode':
      return { ...p, audioMode: a.mode }
    case 'audio': {
      if (p.audio && p.audio.url !== a.clip?.url) revoke(p.audio.url)
      const next = { ...p, audio: a.clip, audioOffset: 0 }
      if (p.source?.kind === 'image') {
        next.trimStart = 0
        next.trimEnd = a.clip ? Math.min(a.clip.duration, MAX_SECONDS) : 0
      }
      return next
    }
    case 'audioOffset':
      return { ...p, audioOffset: a.offset }
    case 'volume':
      return { ...p, volume: a.volume }
    case 'fadeOut':
      return { ...p, fadeOut: a.fadeOut }
  }
}

/** Length of the sticker in seconds. */
export const stickerDuration = (p: Project) => Math.max(0, p.trimEnd - p.trimStart)

/** Replacement-audio start for videos, clamped so the selection fits inside the clip. */
export function audioOffsetFor(p: Project): number {
  if (!p.audio) return 0
  return Math.max(0, Math.min(p.audioOffset, p.audio.duration - stickerDuration(p)))
}

export type ExportBlocker = 'noSource' | 'noAudio' | 'tooShort'

/** Why the project cannot be exported yet (a key the UI translates), or null if it can. */
export function exportBlocker(p: Project): ExportBlocker | null {
  if (!p.source) return 'noSource'
  if (p.audioMode === 'replace' && !p.audio) return 'noAudio'
  if (p.source.kind === 'image' && p.audioMode !== 'replace') return null
  if (stickerDuration(p) < 0.3 && p.source.kind === 'video') return 'tooShort'
  return null
}

