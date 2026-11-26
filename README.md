# Sono

Web app for making **WhatsApp stickers with sound** from a video, or from an image plus audio. Everything runs in the browser with [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm), so files never leave the user's device.

## How it works

WhatsApp's sound stickers (rolling out in beta since November 2026) have **no public file format or API**. They can only be created inside WhatsApp: *Stickers → Create sticker → pick a video → keep the original sound*. WhatsApp keeps roughly the first 5 seconds of the video's audio.

So Sono prepares the ideal input for that step:

| Output | Details | Use |
| --- | --- | --- |
| `sticker-con-sonido.mp4` | 512×512, ≤5 s, H.264 + AAC | Save to the gallery, then import it with WhatsApp's "Create sticker" |
| `sticker.webp` | 512×512 animated WebP, silent, ≤500 KB (auto-retries lower quality) | Classic sticker packs and sticker apps |

### Features
- Upload a video (MP4/MOV/WebM) or an image (PNG/JPG/GIF/WebP)
- Square crop with zoom, or fit with borders (a chosen colour in the MP4, transparent in the WebP)
- Pick the segment on a timeline with thumbnails (max 5 s)
- Sound: keep the original, replace it with an audio file or a mic recording (pick the part on a waveform), or mute; volume up to 200% and an optional fade-out
- Live looping preview
- Download, or share with the Web Share API on mobile

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests for the ffmpeg command builders
npm run build    # static site in dist/
```

Stack: Vite + React 19 + TypeScript + Tailwind 4, `@ffmpeg/ffmpeg` (single-thread core, so no COOP/COEP headers are needed), `react-easy-crop`.

### Code map
- `src/lib/ffmpegArgs.ts`: pure ffmpeg argument builders (unit tested)
- `src/lib/ffmpeg.ts`: lazy ffmpeg.wasm singleton with a command queue
- `src/lib/exporters.ts`: MP4 and WebP export, plus audio-stream probing
- `src/state/project.ts`: editor state (reducer)
- `src/components/*`: uploader, crop, timeline, audio panel, preview, export

## Landing

The landing (`/`) shows a browser window with an illustration of the editor (`src/landing/EditorMock.tsx`)
and, in front of it, a phone with a live WhatsApp-style group chat (`src/landing/ChatDemo.tsx`).
Below 768 px only the phone is shown. The editor itself lives at `/crear`.

- Demo texts: `src/landing/chatScript.ts`
- Stickers: `src/landing/stickers.ts`; drop real files in `public/stickers/` and set `src`
  (animated WebP, GIF or MP4, square 512×512 with a transparent background looks best).

## Deploy

`dist/` is a plain static site and needs no special headers. Note that `ffmpeg-core.wasm` is about 32 MB: it works on Vercel, Netlify and GitHub Pages, but **Cloudflare Pages rejects files over 25 MB**. If you deploy there, load the core from a CDN instead (change `coreURL`/`wasmURL` in `src/lib/ffmpeg.ts`).

Sono is not affiliated with WhatsApp or Meta.
