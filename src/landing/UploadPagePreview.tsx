import { useLayoutEffect, useRef, useState } from 'react'
import { EditorHeader } from '../components/EditorHeader'
import { Uploader } from '../components/Uploader'
import { SCREEN_W } from './EditorMock'

function scrollbarWidth() {
  const el = document.createElement('div')
  el.style.cssText = 'position:absolute;top:-999px;width:100px;height:100px;overflow:scroll'
  document.body.appendChild(el)
  const w = el.offsetWidth - el.clientWidth
  el.remove()
  return w
}

/**
 * The editor's upload page (/crear), laid out at the real viewport size and scaled down to fit the
 * landing's window. When the camera then zooms the window to fill the screen, it lines up with the
 * real page, so navigating there doesn't jump.
 */
export function UploadPagePreview() {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const page = useRef<HTMLDivElement>(null)
  // If the real page will scroll, it gets a scrollbar and its content is narrower by that much.
  const [contentWidth, setContentWidth] = useState(vw)

  useLayoutEffect(() => {
    if (page.current && page.current.scrollHeight > vh) setContentWidth(vw - scrollbarWidth())
  }, [vw, vh])

  const scale = SCREEN_W / vw
  return (
    <div className="relative h-full w-full overflow-hidden bg-stone-50 font-sans dark:bg-stone-950">
      <div className="absolute top-0 left-0 origin-top-left" style={{ width: vw, transform: `scale(${scale})` }}>
        <div
          ref={page}
          className="min-h-screen bg-stone-50 text-stone-900 antialiased dark:bg-stone-950 dark:text-stone-100"
          style={{ width: contentWidth }}
          aria-hidden
          inert
        >
          <EditorHeader stepIndex={0} engine="loading" />
          <main className="mx-auto max-w-6xl px-4 py-8">
            <Uploader onFile={() => undefined} error={null} busy={false} />
          </main>
        </div>
      </div>
    </div>
  )
}
