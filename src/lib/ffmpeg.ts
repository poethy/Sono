import { FFmpeg } from '@ffmpeg/ffmpeg'
import coreURL from '@ffmpeg/core?url'
import wasmURL from '@ffmpeg/core/wasm?url'
import { parseTime } from './ffmpegArgs'

let instance: FFmpeg | null = null
let loading: Promise<FFmpeg> | null = null
/** ffmpeg.wasm can only run one command at a time, so every call goes through this chain. */
let queue: Promise<unknown> = Promise.resolve()

export function loadFFmpeg(): Promise<FFmpeg> {
  if (instance) return Promise.resolve(instance)
  if (!loading) {
    const ff = new FFmpeg()
    loading = ff
      .load({ coreURL, wasmURL })
      .then(() => {
        instance = ff
        return ff
      })
      .catch((e) => {
        loading = null
        throw e
      })
  }
  return loading
}

export function isFFmpegLoaded() {
  return instance !== null
}

export interface RunResult {
  code: number
  log: string
}

/** Runs one ffmpeg command. `onTime` receives the encoded position in seconds. */
export function runFFmpeg(args: string[], onTime?: (seconds: number) => void): Promise<RunResult> {
  const job = queue.then(async () => {
    const ff = await loadFFmpeg()
    const lines: string[] = []
    const onLog = ({ message }: { message: string }) => {
      lines.push(message)
      if (onTime) {
        const t = parseTime(message)
        if (t !== null) onTime(t)
      }
    }
    ff.on('log', onLog)
    try {
      const code = await ff.exec(args)
      return { code, log: lines.join('\n') }
    } finally {
      ff.off('log', onLog)
    }
  })
  queue = job.catch(() => undefined)
  return job
}

export async function writeInput(name: string, data: Blob): Promise<void> {
  const ff = await loadFFmpeg()
  await ff.writeFile(name, new Uint8Array(await data.arrayBuffer()))
}

export async function readOutput(name: string): Promise<Uint8Array<ArrayBuffer>> {
  const ff = await loadFFmpeg()
  const data = await ff.readFile(name)
  if (typeof data === 'string') return new TextEncoder().encode(data)
  return new Uint8Array(data)
}

export async function removeFiles(...names: string[]): Promise<void> {
  const ff = await loadFFmpeg()
  await Promise.all(names.map((n) => ff.deleteFile(n).catch(() => undefined)))
}
