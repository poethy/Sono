import { describe, expect, it } from 'vitest'
import {
  audioFilter,
  buildMp4Args,
  buildWebpArgs,
  extensionFor,
  logHasAudio,
  parseTime,
  videoFilter,
  type RenderOptions,
} from './ffmpegArgs'

const base: RenderOptions = {
  kind: 'video',
  input: 'in.mp4',
  start: 2,
  duration: 4,
  crop: { x: 100.4, y: 0, width: 720, height: 720 },
  fit: 'crop',
  padColor: '#ffffff',
  audioMode: 'original',
  audioOffset: 0,
  volume: 1,
  fadeOut: false,
  sourceHasAudio: true,
}

const after = (args: string[], flag: string) => args[args.indexOf(flag) + 1]

describe('videoFilter', () => {
  it('crops then scales to 512', () => {
    expect(videoFilter(base, 30, false)).toBe('crop=720:720:100:0,scale=512:512:flags=lanczos,fps=30')
  })
  it('pads with colour for mp4', () => {
    const f = videoFilter({ ...base, fit: 'pad', padColor: '#ff0000' }, 30, false)
    expect(f).toContain('force_original_aspect_ratio=decrease')
    expect(f).toContain('color=0xff0000')
  })
  it('pads transparent for webp', () => {
    const f = videoFilter({ ...base, fit: 'pad' }, 15, true)
    expect(f).toContain('format=rgba')
    expect(f).toContain('color=black@0')
  })
})

describe('buildMp4Args', () => {
  it('trims the video input and keeps original audio', () => {
    const a = buildMp4Args(base, 'out.mp4')
    expect(after(a, '-ss')).toBe('2')
    expect(after(a, '-t')).toBe('4')
    expect(a).toContain('0:a:0')
    expect(a).toContain('aac')
    expect(a).not.toContain('-an')
    expect(a.at(-1)).toBe('out.mp4')
  })
  it('drops audio when muted', () => {
    const a = buildMp4Args({ ...base, audioMode: 'mute' }, 'out.mp4')
    expect(a).toContain('-an')
    expect(a.filter((x) => x === '-i')).toHaveLength(1)
  })
  it('drops audio when the source has none', () => {
    expect(buildMp4Args({ ...base, sourceHasAudio: false }, 'o.mp4')).toContain('-an')
  })
  it('uses replacement audio with offset, volume and fade', () => {
    const a = buildMp4Args(
      { ...base, audioMode: 'replace', audioInput: 'aud.mp3', audioOffset: 1.5, volume: 1.5, fadeOut: true },
      'o.mp4',
    )
    expect(a.filter((x) => x === '-i')).toHaveLength(2)
    const i = a.indexOf('aud.mp3')
    expect(a.slice(i - 5, i)).toEqual(['-ss', '1.5', '-t', '4', '-i'])
    const graph = after(a, '-filter_complex')
    expect(graph).toContain('[1:a:0]volume=1.5,afade=t=out')
    expect(a).toContain('[a]')
  })
  it('loops a still image for the duration', () => {
    const a = buildMp4Args(
      { ...base, kind: 'image', input: 'in.png', audioMode: 'replace', audioInput: 'a.webm' },
      'o.mp4',
    )
    expect(a.slice(1, 4)).toEqual(['-loop', '1', '-framerate'])
    expect(a).toContain('1:a:0')
  })
})

describe('buildWebpArgs', () => {
  it('is silent, looping, libwebp', () => {
    const a = buildWebpArgs(base, 'o.webp', { quality: 60, fps: 12 })
    expect(a).toContain('libwebp')
    expect(a).toContain('-an')
    expect(after(a, '-q:v')).toBe('60')
    expect(after(a, '-vf')).toContain('fps=12')
  })
  it('emits a single frame for images', () => {
    const a = buildWebpArgs({ ...base, kind: 'image' }, 'o.webp', { quality: 60, fps: 12 })
    expect(after(a, '-frames:v')).toBe('1')
  })
})

describe('helpers', () => {
  it('audioFilter is null when nothing to do', () => {
    expect(audioFilter(base)).toBeNull()
  })
  it('extensionFor', () => {
    expect(extensionFor('clip.MOV', '')).toBe('mov')
    expect(extensionFor(undefined, 'audio/webm;codecs=opus')).toBe('webm')
    expect(extensionFor(undefined, 'audio/mp4')).toBe('m4a')
  })
  it('logHasAudio', () => {
    expect(logHasAudio('  Stream #0:1[0x2](und): Audio: aac (LC), 44100 Hz')).toBe(true)
    expect(logHasAudio('  Stream #0:0[0x1](und): Video: h264')).toBe(false)
  })
  it('parseTime', () => {
    expect(parseTime('frame=  30 fps=0.0 q=28.0 size=0kB time=00:00:01.50 bitrate=')).toBe(1.5)
    expect(parseTime('nothing')).toBeNull()
  })
})
