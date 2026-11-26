import { useRef, useState, type DragEvent } from 'react'
import { MAX_INPUT_BYTES, formatBytes } from '../lib/media'

interface Props {
  onFile: (file: File) => void
  error: string | null
  busy: boolean
}

export function Uploader({ onFile, error, busy }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)

  const take = (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) {
      setLocalError('Ese archivo no es un video ni una imagen.')
      return
    }
    if (file.size > MAX_INPUT_BYTES) {
      setLocalError(`El archivo pesa ${formatBytes(file.size)}. El máximo es ${formatBytes(MAX_INPUT_BYTES)}.`)
      return
    }
    setLocalError(null)
    onFile(file)
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    setOver(false)
    take(e.dataTransfer.files[0])
  }

  const shown = localError ?? error

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Stickers con sonido, en segundos</h1>
        <p className="mt-3 text-stone-600 dark:text-stone-400">
          Sube un video, o una imagen con un audio. Recórtalo, elige el fragmento y llévalo a WhatsApp.
          Todo se procesa en tu dispositivo: nada se sube a ningún servidor.
        </p>
      </div>

      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        disabled={busy}
        className={`flex w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed px-6 py-16 text-center transition ${
          over
            ? 'border-brand-500 bg-brand-50 dark:bg-brand-700/20'
            : 'border-stone-300 bg-white hover:border-brand-500 hover:bg-brand-50/50 dark:border-stone-700 dark:bg-stone-900 dark:hover:bg-stone-800'
        }`}
      >
        <svg className="h-12 w-12 text-brand-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
          <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" strokeLinecap="round" />
        </svg>
        <span className="text-lg font-semibold">{busy ? 'Leyendo archivo…' : 'Arrastra aquí tu video o imagen'}</span>
        <span className="text-sm text-stone-500">o toca para elegir · MP4, MOV, WebM, PNG, JPG, GIF</span>
      </button>
      <input
        ref={input}
        type="file"
        accept="video/*,image/*"
        className="hidden"
        onChange={(e) => {
          take(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      {shown && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">{shown}</p>}

      <ol className="mt-10 grid gap-4 sm:grid-cols-3">
        {[
          ['1', 'Sube', 'Un video con audio, o una imagen a la que luego le pones sonido.'],
          ['2', 'Edita', 'Recorta el cuadro, elige hasta 5 segundos y el audio que quieras.'],
          ['3', 'Envía', 'Descarga el video y conviértelo en sticker desde WhatsApp.'],
        ].map(([n, title, text]) => (
          <li key={n} className="card">
            <div className="mb-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
              {n}
            </div>
            <div className="font-semibold">{title}</div>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{text}</p>
          </li>
        ))}
      </ol>
    </div>
  )
}
