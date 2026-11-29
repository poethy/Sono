import { useEffect, useRef } from 'react'
import { animateSticker } from './stickerMotion'
import type { DemoSticker } from './stickers'
import { useT } from '../i18n'
import { landingText } from '../i18n/landing'

/** A sticker as it appears in the chat: no bubble, just the artwork. */
export function Sticker({ sticker }: { sticker: DemoSticker | undefined }) {
  const emoji = useRef<HTMLSpanElement>(null)
  const t = useT(landingText).hero

  useEffect(() => {
    if (sticker && !sticker.src && emoji.current) return animateSticker(emoji.current, sticker.animation)
  }, [sticker])

  // Unknown id (e.g. a renamed sticker while the script was edited): show nothing rather than crash.
  if (!sticker) return null

  const media = sticker.src ? (
    sticker.src.endsWith('.mp4') ? (
      <video src={sticker.src} className="h-full w-full object-contain" autoPlay muted loop playsInline />
    ) : (
      // Photo memes: a rounded square with a white border, like meme stickers in WhatsApp.
      <img
        src={sticker.src}
        alt=""
        className="h-[112px] w-[112px] rounded-2xl object-cover shadow-[0_4px_10px_rgba(0,0,0,0.45)] ring-[3px] ring-white"
        draggable={false}
      />
    )
  ) : (
    <span ref={emoji} className="sticker-emoji" aria-hidden>
      {sticker.emoji}
    </span>
  )

  return (
    <div className="relative flex h-[118px] w-[118px] items-center justify-center">
      {media}
      {sticker.sound && (
        // Solid background on purpose: backdrop-filter would create its own GPU layer.
        <span className="absolute top-2 left-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/55">
          {/* muted speaker: the landing never plays sound */}
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-white" fill="currentColor" aria-label={t.soundSticker}>
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <path d="m16.5 9.5 5 5m0-5-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </span>
      )}
    </div>
  )
}
