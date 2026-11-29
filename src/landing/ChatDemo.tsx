import { useEffect, useRef } from 'react'
import { subtitleFor, useChatFeed, type FeedMessage } from './chatFeed'
import { useLang, useT } from '../i18n'
import { landingText } from '../i18n/landing'
import { GROUP_NAMES, ME, MEMBERS } from './chatScript'
import { Sticker } from './Sticker'
import { STICKERS } from './stickers'

type Message = FeedMessage

/** DOM version of the group chat (used by the flat phone fallback). */
export function ChatDemo() {
  const { lang } = useLang()
  const t = useT(landingText).chat
  const { messages, typing } = useChatFeed(lang)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages])

  const subtitle = subtitleFor(typing, t)

  return (
    <div className="flex h-full flex-col bg-[#0b141a] text-[#e9edef]">
      {/* header */}
      <div className="flex items-center gap-2 bg-[#202c33] px-2 pt-11 pb-2">
        <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-[#e9edef]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
          <path d="m15 5-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#06cf9c] to-[#027a48] text-lg">
          🔥
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate text-[15px] font-semibold">{GROUP_NAMES[lang]}</div>
          <div className={`truncate text-[12px] ${typing ? 'text-[#06cf9c]' : 'text-[#8696a0]'}`}>{subtitle}</div>
        </div>
        <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] shrink-0 text-[#e9edef]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <rect x="2.5" y="6.5" width="13" height="11" rx="2.5" />
          <path d="m15.5 10.5 5-3v9l-5-3" strokeLinejoin="round" />
        </svg>
        <svg viewBox="0 0 24 24" className="ml-3 h-5 w-5 shrink-0 text-[#e9edef]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path
            d="M6.6 3.5h2.6l1.4 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* messages */}
      <div ref={scroller} className="chat-wallpaper relative flex-1 overflow-hidden px-2 pb-2">
        <div className="flex min-h-full flex-col justify-end gap-[3px] pt-3">
          <div className="mx-auto mb-2 rounded-lg bg-[#182229] px-3 py-1 text-[11px] text-[#8696a0] shadow">{t.today}</div>
          {messages.map((m, i) => {
            const prev = messages[i - 1]
            const firstOfRun = !prev || prev.line.from !== m.line.from
            return <Row key={m.id} message={m} firstOfRun={firstOfRun} />
          })}
        </div>
      </div>

      {/* input bar */}
      <div className="flex items-center gap-2 bg-[#202c33] px-2 pt-2 pb-7">
        <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-[#8696a0]" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
        <div className="flex h-9 flex-1 items-center rounded-full bg-[#2a3942] px-3 text-[14px] text-[#8696a0]">
          <span className="flex-1">{t.message}</span>
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" strokeLinecap="round" />
          </svg>
        </div>
        <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 text-[#8696a0]" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.5-2h4L15.5 6h2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z" />
          <circle cx="12" cy="12.5" r="3.5" />
        </svg>
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00a884]">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#0b141a]" fill="currentColor" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M6 11a6 6 0 0 0 12 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M12 17v3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
    </div>
  )
}

function Ticks() {
  const t = useT(landingText).chat
  return (
    <svg viewBox="0 0 18 11" className="inline h-[11px] w-[16px] text-[#53bdeb]" fill="none" stroke="currentColor" strokeWidth="1.6" aria-label={t.read}>
      <path d="m1 6 3 3 6-7M7 8l1 1 6-7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Row({ message, firstOfRun }: { message: Message; firstOfRun: boolean }) {
  const { line, time } = message
  const mine = line.from === ME
  const member = mine ? null : MEMBERS[line.from]

  return (
    <div className={`chat-in flex items-start gap-1.5 ${mine ? 'justify-end' : ''} ${firstOfRun ? 'mt-1.5' : ''}`}>
      {!mine && (
        <div className="w-7 shrink-0">
          {firstOfRun && (
            <div
              className="flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold text-[#0b141a]"
              style={{ backgroundColor: member!.color }}
            >
              {member!.name[0]}
            </div>
          )}
        </div>
      )}

      {'sticker' in line ? (
        <div className="relative">
          <Sticker sticker={STICKERS[line.sticker]} />
          <span className="absolute right-1 bottom-1 flex items-center gap-0.5 rounded-full bg-[#0b141a]/70 px-1.5 py-px text-[10px] text-[#e9edef]/80">
            {time}
            {mine && <Ticks />}
          </span>
        </div>
      ) : (
        <div
          className={`relative max-w-[78%] rounded-lg px-2 pt-1 pb-1 text-[14px] leading-snug shadow-sm ${
            mine ? 'bg-[#005c4b]' : 'bg-[#202c33]'
          } ${firstOfRun ? (mine ? 'rounded-tr-none' : 'rounded-tl-none') : ''}`}
        >
          {firstOfRun && (
            <svg
              viewBox="0 0 8 13"
              className={`absolute top-0 h-[13px] w-2 ${mine ? '-right-2 text-[#005c4b]' : '-left-2 -scale-x-100 text-[#202c33]'}`}
              fill="currentColor"
              aria-hidden
            >
              <path d="M0 0h8L1.5 9.5C1 10.3 0 10 0 9z" />
            </svg>
          )}
          {firstOfRun && member && (
            <div className="text-[12.5px] font-semibold" style={{ color: member.color }}>
              {member.name}
            </div>
          )}
          <span>{line.text}</span>
          {/* spacer so the text never runs under the timestamp */}
          <span className="inline-block w-[52px]" />
          <span className="absolute right-2 bottom-1 flex items-center gap-0.5 text-[10.5px] text-[#e9edef]/60">
            {time}
            {mine && <Ticks />}
          </span>
        </div>
      )}
    </div>
  )
}
