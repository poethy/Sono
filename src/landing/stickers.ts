/**
 * Stickers used in the landing chat demo.
 *
 * To use real stickers, drop the files in `public/stickers/` and set `src`
 * (e.g. `src: '/stickers/risa.webp'`). Animated WebP, GIF or MP4 all work;
 * square 512×512 with a transparent background looks best.
 * While `src` is empty, an animated emoji placeholder is shown instead.
 */
export interface DemoSticker {
  id: string
  src?: string
  /** Placeholder shown while there is no `src`. */
  emoji: string
  animation: 'shake' | 'bounce' | 'spin' | 'pulse' | 'wobble' | 'float'
  /** Whether it is shown as a sound sticker (speaker badge). Sound never plays on the landing. */
  sound: boolean
}

export const STICKERS: Record<string, DemoSticker> = {
  // Photo memes (public/stickers)
  hola: { id: 'hola', src: '/stickers/hola.webp', emoji: '👋', animation: 'float', sound: true },
  feliz: { id: 'feliz', src: '/stickers/feliz.webp', emoji: '🐶', animation: 'bounce', sound: true },
  cansao: { id: 'cansao', src: '/stickers/cansao.webp', emoji: '😴', animation: 'wobble', sound: true },
  todoBien: { id: 'todoBien', src: '/stickers/todo-bien.webp', emoji: '🔥', animation: 'pulse', sound: true },
  confundido: { id: 'confundido', src: '/stickers/confundido.webp', emoji: '❓', animation: 'float', sound: true },
  // Animated emoji
  risa: { id: 'risa', emoji: '😂', animation: 'shake', sound: true },
  llorar: { id: 'llorar', emoji: '😭', animation: 'wobble', sound: true },
  fiesta: { id: 'fiesta', emoji: '🥳', animation: 'bounce', sound: true },
  fuego: { id: 'fuego', emoji: '🔥', animation: 'pulse', sound: true },
  ojos: { id: 'ojos', emoji: '👀', animation: 'float', sound: false },
}
