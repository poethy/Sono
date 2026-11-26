import { useEffect, useState } from 'react'
import { INITIAL_COUNT, ME, MEMBERS, SCRIPT, type ScriptLine } from './chatScript'

export interface FeedMessage {
  id: number
  line: ScriptLine
  time: string
  /** performance.now() when it appeared; drives the entrance animation. */
  addedAt: number
}

export interface Feed {
  messages: FeedMessage[]
  /** Member key that is typing right now, if any. */
  typing: string | null
}

const MAX_MESSAGES = 30

const clock = () => new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false })

/** How long the sender "types" before a line appears. */
function typingTime(line: ScriptLine) {
  if ('sticker' in line) return 900
  return Math.min(2400, Math.max(800, line.text.length * 45))
}

export function subtitleFor(typing: string | null): string {
  if (typing) return `${MEMBERS[typing].name} está escribiendo…`
  return `${Object.values(MEMBERS)
    .map((m) => m.name)
    .join(', ')}, Tú`
}

/** Plays SCRIPT in an endless loop, like a live group chat. */
export function useChatFeed(): Feed {
  const [messages, setMessages] = useState<FeedMessage[]>(() =>
    SCRIPT.slice(0, INITIAL_COUNT).map((line, i) => ({ id: i, line, time: clock(), addedAt: -1e9 })),
  )
  const [typing, setTyping] = useState<string | null>(null)

  useEffect(() => {
    let index = INITIAL_COUNT
    let nextId = INITIAL_COUNT
    let timer: ReturnType<typeof setTimeout>

    const step = () => {
      const line = SCRIPT[index % SCRIPT.length]
      setTyping(line.from === ME ? null : line.from)
      timer = setTimeout(() => {
        setTyping(null)
        const msg = { id: nextId++, line, time: clock(), addedAt: performance.now() }
        setMessages((m) => [...m.slice(-(MAX_MESSAGES - 1)), msg])
        index++
        timer = setTimeout(step, 500 + Math.random() * 900)
      }, typingTime(line))
    }

    timer = setTimeout(step, 1200)
    return () => clearTimeout(timer)
  }, [])

  return { messages, typing }
}
