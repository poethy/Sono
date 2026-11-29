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

The landing (`/`) is one long scroll page with smooth scrolling ([Lenis](https://github.com/darkroomengineering/lenis)):

- `src/landing/Story.tsx`: hero and "Cómo funciona" as one pinned scene scrubbed by scroll. The phone rises
  from under the headline, the page turns dark and four steps play around it (phone screens in
  `StepScreens.tsx`; the last one is the live group chat from `ChatDemo.tsx`).
- `src/landing/Sections.tsx`: marquee band, the scroll-lit statement and the features bento.
- `src/landing/Landing.tsx`: nav, closing call to action with the editor window (`EditorMock.tsx`), and the
  "Abrir el editor" transition that zooms into that window and lands on the real `/crear` page.
- Palette and fonts (Bricolage Grotesque, Geist) are tokens in `src/index.css` (`paper`, `ink`, `volt`).
- Demo texts: `src/landing/chatScript.ts`
- Stickers: `src/landing/stickers.ts`; drop real files in `public/stickers/` and set `src`
  (animated WebP, GIF or MP4, square 512×512 with a transparent background looks best).

## Community (optional)

People can publish their stickers to a public gallery (`/explorar`), like and download others' stickers, and have a profile (`/u/<username>`). Creating stickers still works without an account and fully on-device; nothing is uploaded unless someone chooses "Publish".

- Backend: [Supabase](https://supabase.com) (auth, Postgres, storage). Schema, triggers and row level security live in `supabase/migrations/`.
- Client code: `src/community/` (client, auth, data access, pages) and `src/lib/router.ts` (tiny router for `/explorar`, `/s/:id`, `/u/:username`, `/perfil`, `/admin`).
- Config: copy `.env.example` to `.env.local` with your project's URL and publishable key. Without them the editor works and community pages show "unavailable".
- Sign-in: Google, GitHub and email magic links. In Supabase → Authentication → URL Configuration set the Site URL and add `https://<your-domain>/**` and `http://localhost:5173/**` as redirect URLs; Google and GitHub need OAuth apps whose callback is `https://<project>.supabase.co/auth/v1/callback`.
- Moderation: each sticker can be reported; three reports hide it. Admins (`profiles.is_admin`, set by SQL) review them at `/admin`.

## Deploy

`dist/` is a plain static site and needs no special headers. Note that `ffmpeg-core.wasm` is about 32 MB: it works on Vercel, Netlify and GitHub Pages, but **Cloudflare Pages rejects files over 25 MB**. If you deploy there, load the core from a CDN instead (change `coreURL`/`wasmURL` in `src/lib/ffmpeg.ts`).

## License

[MIT](LICENSE) © Juan José Ospina Orozco. The demo stickers in `public/stickers/` are meme images and are not covered by this license.

Sono is not affiliated with WhatsApp or Meta.
