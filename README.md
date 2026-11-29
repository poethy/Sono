<p align="center">
  <a href="https://sonostickers.vercel.app">
    <img src="public/favicon.svg" alt="Sono logo: a sound sticker with its corner peeling off" width="96" height="96">
  </a>
</p>

<h1 align="center">sono.</h1>

<p align="center">
  <strong>WhatsApp stickers with sound, made in your browser.</strong><br>
  Upload a video, trim the moment, pick the sound and take it to the group chat.
</p>

<p align="center">
  <a href="https://sonostickers.vercel.app"><img alt="Live demo" src="https://img.shields.io/badge/demo-sonostickers.vercel.app-cdf24a?style=flat-square&labelColor=0d0d0b"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-97c459?style=flat-square&labelColor=0d0d0b"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-85b7eb?style=flat-square&labelColor=0d0d0b&logo=react&logoColor=white">
  <img alt="ffmpeg.wasm" src="https://img.shields.io/badge/ffmpeg-wasm-fac775?style=flat-square&labelColor=0d0d0b">
  <img alt="Supabase" src="https://img.shields.io/badge/backend-Supabase-5dcaa5?style=flat-square&labelColor=0d0d0b&logo=supabase&logoColor=white">
</p>

<p align="center">
  <a href="https://sonostickers.vercel.app/crear"><b>Make a sticker</b></a> ·
  <a href="https://sonostickers.vercel.app/explorar">Explore the community</a> ·
  <a href="README.es.md">Leer en español</a> ·
  <a href="https://github.com/poethy/Sono/issues">Report a bug</a>
</p>

<!-- Demo GIF goes here: record ~10 s of upload → trim → sound → chat and save it as docs/demo.gif -->

## What it does

| | |
| --- | --- |
| 🔒 **100% in your browser** | Videos, audio and recordings are processed on your device with ffmpeg.wasm. Nothing is uploaded unless you choose to publish. |
| ✂️ **Trim and frame** | Square crop with zoom, or fit with borders. Pick up to 5 seconds on a timeline with thumbnails. |
| 🎙️ **Any sound** | Keep the video's audio, use another file or record your voice. Up to 200% volume and an optional fade-out. |
| 📲 **Ready for WhatsApp** | Saves a 512×512 MP4 straight to your gallery (on iPhone, via “Save Video”), plus an animated WebP for classic packs. |
| 👥 **Community** | Publish your stickers, like and download others’, and get a public profile. |
| 🌍 **Español / English** | The whole app, with light and dark themes, on phones and desktop. |

## How it works

```mermaid
flowchart LR
  A["1 · Upload<br/>video or image"] --> B["2 · Trim<br/>up to 5 s"]
  B --> C["3 · Sound<br/>video, file or mic"]
  C --> D["4 · Export<br/>MP4 + WebP"]
  D --> E["WhatsApp<br/>Create sticker"]
  D -. optional .-> F["Publish to<br/>Sono community"]
```

WhatsApp's sound stickers (rolling out in beta since November 2026) have **no public file format or API**: they can only be made inside WhatsApp from a video in your gallery (*Stickers → Create sticker → pick a video → keep the original sound*), and WhatsApp keeps about the first 5 seconds of audio. Sono prepares exactly the right video for that step.

| Output | Details | Use |
| --- | --- | --- |
| `sticker-with-sound.mp4` | 512×512, ≤5 s, H.264 + AAC | Save to the gallery, then import it with WhatsApp's “Create sticker” |
| `sticker.webp` | 512×512 animated WebP, silent, ≤500 KB (retries at lower quality) | Classic sticker packs and sticker apps |

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI["React 19 app<br/>landing · editor · community"]
    FF["ffmpeg.wasm<br/>MP4 + WebP export"]
    UI --> FF
  end
  UI -- "publish, like, report<br/>(optional, signed in)" --> SB[("Supabase<br/>Auth · Postgres · Storage")]
  SB -- "explore, profiles" --> UI
  V["Vercel<br/>static hosting"] -. serves .-> UI
```

## For developers

<details open>
<summary><b>Run it locally</b></summary>

```bash
npm install
cp .env.example .env.local   # optional: only needed for the community features
npm run dev                  # http://localhost:5173
npm test                     # unit tests (ffmpeg command builders, router)
npm run build                # static site in dist/
```

Stack: Vite, React 19, TypeScript, Tailwind 4, `@ffmpeg/ffmpeg` (single-thread core, so no COOP/COEP headers are needed), `react-easy-crop`, Lenis and `@supabase/supabase-js`.

Without the Supabase variables the editor works normally and community pages say they're unavailable.
</details>

<details>
<summary><b>Set up the community (Supabase, Google, GitHub)</b></summary>

1. Create a Supabase project and run the SQL in `supabase/migrations/` in order. It creates profiles, stickers, likes and reports with row level security, the counter triggers, auto-hiding after three reports and the public `stickers` storage bucket.
2. Put the project URL and publishable key in `.env.local` (see `.env.example`) and in your host's environment variables.
3. In **Authentication → URL Configuration**, set the Site URL to your domain and add `https://<your-domain>/**` and `http://localhost:5173/**` as redirect URLs.
4. **Google:** create an OAuth client (Web) in Google Cloud with the redirect URI `https://<project>.supabase.co/auth/v1/callback`, publish the consent screen, and paste the client ID and secret in **Authentication → Providers → Google**.
5. **GitHub:** create an OAuth App with the same callback URL and paste its client ID and secret in **Providers → GitHub**.
6. Email magic links work out of the box; for real traffic connect your own SMTP in **Authentication → SMTP Settings**.
7. Make yourself a moderator: `update public.profiles set is_admin = true where username = '<you>';`, then review reports at `/admin`.
</details>

<details>
<summary><b>Code map</b></summary>

| Path | What's there |
| --- | --- |
| `src/landing/` | The landing: pinned scroll story (`Story.tsx`), phone screens, sections, live chat demo and the zoom into the editor |
| `src/components/` | Editor: uploader, crop, timeline (`RangeSlider.tsx`, with zoom for long files), audio panel, preview, export |
| `src/lib/` | ffmpeg argument builders (unit tested), export pipeline, media helpers, router, share/download helpers, theme |
| `src/community/` | Supabase client, auth (popup OAuth + magic links), data access, explore, sticker, profile, admin and privacy pages |
| `src/i18n/` | Spanish and English texts per area (`landing`, `editor`, `community`, `legal`); `en` is type-checked against `es` |
| `supabase/migrations/` | Database schema, policies and storage |
| `src/index.css` | Design tokens (`paper`, `ink`, `volt`), fonts (Bricolage Grotesque, Geist) and landing animations |
</details>

<details>
<summary><b>Deploy</b></summary>

`dist/` is a plain static site with an SPA rewrite (`vercel.json`). Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the host's environment.

`ffmpeg-core.wasm` is about 32 MB: fine on Vercel, Netlify and GitHub Pages, but **Cloudflare Pages rejects files over 25 MB**. There, load the core from a CDN instead (`coreURL`/`wasmURL` in `src/lib/ffmpeg.ts`).
</details>

<details>
<summary><b>Customise the landing demo</b></summary>

- Chat script (both languages): `src/landing/chatScript.ts`
- Demo stickers: `src/landing/stickers.ts`; drop files in `public/stickers/` and set `src` (animated WebP, GIF or MP4, square 512×512 with a transparent background looks best).
</details>

## Credits and license

Designed and built by [Juan José Ospina Orozco](https://ospinaorozco.com) ([@poethy](https://github.com/poethy)).

[MIT](LICENSE). The demo stickers in `public/stickers/` are meme images and are not covered by this license. See the [privacy policy](https://sonostickers.vercel.app/privacidad).

Sono is not affiliated with WhatsApp or Meta.
