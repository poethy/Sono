import { useT } from '../i18n'
import { landingText } from '../i18n/landing'

/**
 * Illustration of the Sono editor inside a browser window, for the landing hero.
 * Static markup with a couple of light animations; it does not run the real editor.
 * Designed at 720×470 px; the hero scales the whole composition.
 */

const THUMBS = ['#86efac', '#7dd3fc', '#a7f3d0', '#bae6fd', '#86efac', '#93c5fd', '#bbf7d0', '#7dd3fc', '#a7f3d0', '#86efac']
// Fixed bar heights so the waveform looks the same on every render.
const WAVE = [30, 55, 40, 75, 60, 90, 45, 70, 85, 50, 65, 95, 55, 40, 80, 60, 35, 70, 50, 30, 60, 45, 75, 40]

function Card({ title, children, className = '' }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-[14px] border border-stone-200/70 bg-white p-3 ${className}`}>
      <div className="mb-2 text-[11px] font-semibold text-stone-800">{title}</div>
      {children}
    </div>
  )
}

/** Size of the illustrated video frame; the crop is the centred VIDEO_H × VIDEO_H square. */
export const VIDEO_W = 392
export const VIDEO_H = 196
export const CROP_X = (VIDEO_W - VIDEO_H) / 2

/** A sunny "video frame" with the goat that becomes the sticker. Always drawn at VIDEO_W × VIDEO_H. */
export function Frame({ className = '', style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`overflow-hidden bg-[linear-gradient(180deg,#7dd3fc_0%,#bae6fd_55%,#86efac_55%,#4ade80_100%)] ${className}`}
      style={{ width: VIDEO_W, height: VIDEO_H, ...style }}
    >
      <div className="absolute top-[14%] left-[12%] h-5 w-10 rounded-full bg-white/80 blur-[1px]" />
      <div className="absolute top-[22%] right-[14%] h-4 w-8 rounded-full bg-white/70 blur-[1px]" />
      {/* centred by the animation itself (translateX(-50%)), see .mock-goat */}
      <span className="mock-goat absolute bottom-[12%] left-1/2 text-[64px] leading-none drop-shadow-md">🐐</span>
    </div>
  )
}

/** The cropped square of the frame, scaled to `size`: exactly what the editor's crop box shows. */
function Cropped({ size }: { size: number }) {
  return (
    <div className="relative overflow-hidden" style={{ width: size, height: size }}>
      <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${size / VIDEO_H})` }}>
        <Frame className="absolute top-0" style={{ left: -CROP_X }} />
      </div>
    </div>
  )
}

interface EditorMockProps {
  /** The window's screen; the landing zooms into it. */
  screenRef?: React.Ref<HTMLDivElement>
  /** The editor illustration layer, so it can be dissolved. */
  illustrationRef?: React.Ref<HTMLDivElement>
  /** Layer drawn over the illustration (the real upload screen during the intro animation). */
  overlay?: React.ReactNode
  overlayRef?: React.Ref<HTMLDivElement>
}

/** Inner width/height of the window's screen, in design pixels. */
export const SCREEN_W = 700
export const SCREEN_H = 428

export function EditorMock({ screenRef, illustrationRef, overlay, overlayRef }: EditorMockProps) {
  return (
    <div className="h-[470px] w-[720px] rounded-[18px] bg-[#1c1b1f] px-2.5 pb-2.5 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] ring-1 ring-white/10">
      {/* window chrome */}
      <div className="flex h-8 items-center gap-1.5 px-1.5">
        <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/25" />
      </div>

      <div ref={screenRef} className="relative h-[428px] overflow-hidden rounded-[10px] bg-stone-50 dark:bg-stone-950">
        <div ref={illustrationRef} className="absolute inset-0">
          <EditorIllustration />
        </div>
        {overlay && (
          <div ref={overlayRef} className="absolute inset-0" style={{ opacity: 0 }}>
            {overlay}
          </div>
        )}
      </div>
    </div>
  )
}

function EditorIllustration() {
  const t = useT(landingText).mock
  return (
      <div className="h-full overflow-hidden bg-stone-50 text-stone-900">
        {/* app header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-white px-4 py-2.5">
          <div className="font-display flex items-center gap-1.5 text-[14px] font-extrabold tracking-[-0.03em]">
            <img src="/favicon.svg" alt="" className="h-5 w-5" />
            sono
          </div>
          <div className="flex items-center gap-1.5 text-[10px]">
            {t.steps.map((s, i) => (
              <span key={s} className="flex items-center gap-1">
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                    i <= 1 ? 'bg-ink text-volt' : 'bg-stone-200 text-stone-500'
                  }`}
                >
                  {i + 1}
                </span>
                <span className={i === 1 ? 'font-semibold' : 'text-stone-500'}>{s}</span>
                {i < 2 && <span className="mx-0.5 h-px w-3 bg-stone-300" />}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_230px] gap-3 p-3">
          {/* left: crop + timeline */}
          <div className="space-y-3">
            <Card title={t.crop}>
              <div className="relative h-[196px] overflow-hidden rounded-lg bg-stone-900">
                {/* the video, letterboxed, with everything outside the square crop dimmed */}
                <div className="absolute top-0 left-1/2" style={{ width: VIDEO_W, height: VIDEO_H, marginLeft: -VIDEO_W / 2 }}>
                  <Frame className="absolute inset-0" />
                  <div className="absolute inset-y-0 left-0 bg-black/45" style={{ width: CROP_X }} />
                  <div className="absolute inset-y-0 right-0 bg-black/45" style={{ width: CROP_X }} />
                  <div className="absolute inset-y-0 border-2 border-white/90" style={{ left: CROP_X, width: VIDEO_H }}>
                    <div className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
                    <div className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
                    <div className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
                    <div className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
                  </div>
                </div>
              </div>
            </Card>
            <Card title={t.clip}>
              <div className="mb-1.5 flex justify-between text-[9px] text-stone-500">
                <span>{t.dragHint}</span>
                <span className="tabular-nums">
                  1.2 s – 4.4 s · <b className="text-brand-700">3.2 s</b>
                </span>
              </div>
              <div className="relative mx-1.5 h-9 rounded-lg">
                <div className="absolute inset-0 flex overflow-hidden rounded-lg">
                  {THUMBS.map((c, i) => (
                    <div key={i} className="flex flex-1 items-end justify-center" style={{ background: c }}>
                      <span className="text-[13px] leading-6">{i % 3 === 1 ? '🐐' : ''}</span>
                    </div>
                  ))}
                </div>
                <div className="absolute inset-y-0 left-0 w-[12%] rounded-l-lg bg-black/45" />
                <div className="absolute inset-y-0 right-0 w-[56%] rounded-r-lg bg-black/45" />
                <div className="absolute inset-y-0 left-[12%] w-[32%] border-y-[3px] border-brand-500">
                  <div className="mock-playhead absolute inset-y-0 w-0.5 bg-white shadow" />
                </div>
                <div className="absolute inset-y-0 left-[12%] w-2.5 -translate-x-1/2 rounded bg-brand-500" />
                <div className="absolute inset-y-0 left-[44%] w-2.5 -translate-x-1/2 rounded bg-brand-500" />
              </div>
            </Card>
          </div>

          {/* right: preview + sound + action (partly behind the phone) */}
          <div className="space-y-3">
            <Card title={t.preview}>
              <div className="flex justify-center rounded-lg bg-[#e9e3d8] p-2.5">
                <div className="relative overflow-hidden rounded-md">
                  <Cropped size={92} />
                  <span className="absolute right-1 bottom-1 rounded-full bg-black/60 px-1.5 text-[8px] text-white">🔊 3.2 s</span>
                </div>
              </div>
            </Card>
            <Card title={t.sound}>
              <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-stone-100 p-0.5 text-[8.5px]">
                <span className="rounded-md px-1 py-1 text-center text-stone-500">{t.fromVideo}</span>
                <span className="rounded-md bg-white px-1 py-1 text-center font-medium shadow-sm">{t.otherAudio}</span>
                <span className="rounded-md px-1 py-1 text-center text-stone-500">{t.noSound}</span>
              </div>
              <div className="relative mt-2 flex h-8 items-center gap-px rounded-md bg-stone-200 px-1">
                {WAVE.map((h, i) => (
                  <div key={i} className="flex-1 rounded-full bg-stone-400" style={{ height: `${h}%` }} />
                ))}
                <div className="absolute inset-y-0 left-[20%] w-[38%] rounded border-y-2 border-brand-500 bg-brand-500/10" />
              </div>
            </Card>
            <div className="rounded-full bg-ink py-2 text-center text-[11px] font-semibold text-paper">{t.create}</div>
          </div>
        </div>
      </div>
  )
}
