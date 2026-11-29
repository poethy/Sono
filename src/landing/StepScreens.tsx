/**
 * Phone screens for the "Cómo funciona" story: a stylised, dark version of the Sono editor,
 * one screen per step. Laid out at the phone's logical width (390 px), static apart from
 * light CSS loops. They illustrate the flow; they do not run the real editor.
 */
import { useT } from '../i18n'
import { landingText } from '../i18n/landing'
import { CROP_X, Frame, VIDEO_H, VIDEO_W } from './EditorMock'

const VOLT = '#cdf24a'
// Fixed bar heights so the waveform looks the same on every render.
const WAVE = [22, 38, 30, 55, 70, 48, 82, 64, 90, 58, 40, 66, 95, 72, 50, 34, 60, 86, 74, 44, 28, 52, 68, 80, 46, 30, 58, 76, 40, 24, 36, 62]
const THUMBS = ['#86efac', '#7dd3fc', '#a7f3d0', '#bae6fd', '#86efac', '#93c5fd', '#bbf7d0', '#7dd3fc']

function AppBar({ step }: { step: number }) {
  return (
    <div className="flex items-center justify-between px-5 pt-14 pb-4">
      <div className="flex items-center gap-2 text-[17px] font-bold tracking-tight">
        <img src="/favicon.svg" alt="" className="h-6 w-6" />
        Sono
      </div>
      <div className="flex items-center gap-1.5">
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-1.5 rounded-full" style={{ width: i === step ? 22 : 6, background: i <= step ? VOLT : '#ffffff33' }} />
        ))}
      </div>
    </div>
  )
}

function Title({ kicker, children }: { kicker: string; children: React.ReactNode }) {
  return (
    <div className="px-5 pb-5">
      <div className="font-mono text-[11px] tracking-[0.18em] text-white/45 uppercase">{kicker}</div>
      <div className="font-display mt-1 text-[30px] leading-[1.02] font-bold tracking-[-0.02em]">{children}</div>
    </div>
  )
}

const shell = 'flex h-full flex-col bg-[#11110f] text-white'

export function UploadScreen() {
  const t = useT(landingText).phone
  return (
    <div className={shell}>
      <AppBar step={0} />
      <Title kicker={t.step(1)}>{t.uploadTitle}</Title>
      <div className="mx-5 flex flex-1 flex-col items-center justify-center gap-3 rounded-[28px] border-2 border-dashed border-white/15 bg-white/[0.03] text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-full" style={{ background: VOLT }}>
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-[#11110f]" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
            <path d="M12 16V4m0 0-4 4m4-4 4 4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" strokeLinecap="round" />
          </svg>
        </div>
        <div className="text-[17px] font-semibold">{t.tapToChoose}</div>
        <div className="px-8 text-[12.5px] text-white/45">{t.formats}</div>
      </div>
      {/* the file being read */}
      <div className="mx-5 mt-4 mb-10 flex items-center gap-3 rounded-2xl bg-white/[0.06] p-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl">
          <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${48 / VIDEO_H})` }}>
            <Frame className="absolute top-0" style={{ left: -CROP_X }} />
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex justify-between text-[13px]">
            <span className="truncate font-medium">{t.fileName}</span>
            <span className="text-white/45">12 s</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
            <div className="upload-bar h-full rounded-full" style={{ background: VOLT }} />
          </div>
        </div>
      </div>
    </div>
  )
}

export function TrimScreen() {
  const t = useT(landingText).phone
  const frameW = 350
  const k = frameW / VIDEO_W
  return (
    <div className={shell}>
      <AppBar step={1} />
      <Title kicker={t.step(2)}>{t.trimTitle}</Title>
      {/* crop */}
      <div className="relative mx-5 overflow-hidden rounded-[22px] bg-black" style={{ height: VIDEO_H * k }}>
        <div className="absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${k})`, width: VIDEO_W, height: VIDEO_H }}>
          <Frame className="absolute inset-0" />
          <div className="absolute inset-y-0 left-0 bg-black/55" style={{ width: CROP_X }} />
          <div className="absolute inset-y-0 right-0 bg-black/55" style={{ width: CROP_X }} />
          <div className="absolute inset-y-0 rounded-md border-2" style={{ left: CROP_X, width: VIDEO_H, borderColor: VOLT }}>
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
          </div>
        </div>
      </div>
      <div className="mx-5 mt-3 flex items-center gap-3 text-[12px] text-white/50">
        <span>{t.zoom}</span>
        <div className="relative h-1 flex-1 rounded-full bg-white/15">
          <div className="absolute inset-y-0 left-0 w-[35%] rounded-full bg-white/70" />
          <div className="absolute top-1/2 left-[35%] h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
        </div>
      </div>

      {/* timeline */}
      <div className="mx-5 mt-auto mb-10 rounded-[22px] bg-white/[0.06] p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-[13px] font-medium">{t.clip}</span>
          <span className="font-mono text-[12px] text-white/50 tabular-nums">
            1.2 s – 4.4 s · <b style={{ color: VOLT }}>3.2 s</b>
          </span>
        </div>
        <div className="relative mx-2 h-14">
          <div className="absolute inset-0 flex overflow-hidden rounded-xl">
            {THUMBS.map((c, i) => (
              <div key={i} className="flex flex-1 items-end justify-center" style={{ background: c }}>
                <span className="text-[18px] leading-8">{i % 3 === 1 ? '🐐' : ''}</span>
              </div>
            ))}
          </div>
          <div className="absolute inset-y-0 left-0 w-[14%] rounded-l-xl bg-black/60" />
          <div className="absolute inset-y-0 right-0 w-[50%] rounded-r-xl bg-black/60" />
          <div className="absolute inset-y-0 left-[14%] w-[36%] border-y-[3px]" style={{ borderColor: VOLT }}>
            <div className="mock-playhead absolute inset-y-0 w-0.5 bg-white shadow" />
          </div>
          <div className="absolute inset-y-0 left-[14%] w-3 -translate-x-1/2 rounded-md" style={{ background: VOLT }} />
          <div className="absolute inset-y-0 left-[50%] w-3 -translate-x-1/2 rounded-md" style={{ background: VOLT }} />
        </div>
        <div className="mt-3 text-[11.5px] text-white/40">{t.maxSeconds}</div>
      </div>
    </div>
  )
}

export function SoundScreen() {
  const t = useT(landingText).phone
  return (
    <div className={shell}>
      <AppBar step={2} />
      <Title kicker={t.step(3)}>{t.soundTitle}</Title>
      <div className="mx-5 grid grid-cols-2 gap-1.5 rounded-2xl bg-white/[0.06] p-1.5 text-[13px]">
        {t.soundOptions.map((o, i) => (
          <span
            key={o}
            className={`rounded-xl py-2.5 text-center ${i === 2 ? 'font-semibold text-[#11110f]' : 'text-white/55'}`}
            style={i === 2 ? { background: VOLT } : undefined}
          >
            {o}
          </span>
        ))}
      </div>

      {/* waveform with the chosen part */}
      <div className="relative mx-5 mt-5 flex h-28 items-center gap-[3px] rounded-[22px] bg-white/[0.04] px-3">
        {WAVE.map((h, i) => {
          const on = i >= 7 && i < 21
          return (
            <span
              key={i}
              className={`flex-1 rounded-full ${on ? 'eq-bar' : ''}`}
              style={{
                height: `${h}%`,
                background: on ? VOLT : '#ffffff26',
                ['--d' as string]: `${(i % 7) * -0.13}s`,
                ['--h' as string]: '1',
              }}
            />
          )
        })}
        <div className="absolute inset-y-2 left-[24%] w-[42%] rounded-xl border-2" style={{ borderColor: `${VOLT}99` }} />
      </div>

      <div className="mx-5 mt-5 space-y-4 rounded-[22px] bg-white/[0.06] p-4 text-[13px]">
        <div className="flex items-center gap-3">
          <span className="w-16 text-white/60">{t.volume}</span>
          <div className="relative h-1 flex-1 rounded-full bg-white/15">
            <div className="absolute inset-y-0 left-0 w-[60%] rounded-full" style={{ background: VOLT }} />
            <div className="absolute top-1/2 left-[60%] h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
          </div>
          <span className="w-10 text-right font-mono text-white/70">120%</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-white/60">{t.fadeOut}</span>
          <span className="relative h-6 w-10 rounded-full" style={{ background: VOLT }}>
            <span className="absolute top-0.5 right-0.5 h-5 w-5 rounded-full bg-[#11110f]" />
          </span>
        </div>
      </div>

      <div className="mt-auto mb-10 flex justify-center">
        <div className="relative flex h-[72px] w-[72px] items-center justify-center rounded-full" style={{ background: VOLT }}>
          <span className="sound-ring absolute inset-0 rounded-full border-2" style={{ borderColor: VOLT }} />
          <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8 text-[#11110f]" fill="currentColor" aria-hidden>
            <path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z" />
          </svg>
        </div>
      </div>
    </div>
  )
}
