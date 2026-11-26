export interface Recording {
  blob: Blob
  /** Measured with a clock, because Chrome writes WebM files without a duration. */
  duration: number
  mimeType: string
}

export interface RecorderHandle {
  stop(): Promise<Recording>
  cancel(): void
}

const PREFERRED = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg']

export function canRecord(): boolean {
  return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
}

export async function startRecording(): Promise<RecorderHandle> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  const mimeType = PREFERRED.find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
  const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined)
  const chunks: Blob[] = []
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
  const startedAt = performance.now()
  rec.start(100)

  const release = () => stream.getTracks().forEach((t) => t.stop())

  return {
    stop: () =>
      new Promise((resolve) => {
        rec.onstop = () => {
          release()
          const type = rec.mimeType || mimeType || 'audio/webm'
          resolve({
            blob: new Blob(chunks, { type }),
            duration: (performance.now() - startedAt) / 1000,
            mimeType: type,
          })
        }
        rec.stop()
      }),
    cancel: () => {
      rec.onstop = null
      if (rec.state !== 'inactive') rec.stop()
      release()
    },
  }
}
