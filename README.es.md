<p align="center">
  <a href="https://sonostickers.vercel.app">
    <img src="public/favicon.svg" alt="Logo de Sono: un sticker con sonido con la esquina despegada" width="96" height="96">
  </a>
</p>

<h1 align="center">sono.</h1>

<p align="center">
  <strong>Stickers con sonido para WhatsApp, hechos en tu navegador.</strong><br>
  Sube un video, recorta el momento, elige el sonido y llévalo al grupo.
</p>

<p align="center">
  <a href="https://sonostickers.vercel.app"><img alt="Demo en vivo" src="https://img.shields.io/badge/demo-sonostickers.vercel.app-cdf24a?style=flat-square&labelColor=0d0d0b"></a>
  <a href="LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/licencia-MIT-97c459?style=flat-square&labelColor=0d0d0b"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-85b7eb?style=flat-square&labelColor=0d0d0b&logo=react&logoColor=white">
  <img alt="ffmpeg.wasm" src="https://img.shields.io/badge/ffmpeg-wasm-fac775?style=flat-square&labelColor=0d0d0b">
  <img alt="Supabase" src="https://img.shields.io/badge/backend-Supabase-5dcaa5?style=flat-square&labelColor=0d0d0b&logo=supabase&logoColor=white">
</p>

<p align="center">
  <a href="https://sonostickers.vercel.app/crear"><b>Crear un sticker</b></a> ·
  <a href="https://sonostickers.vercel.app/explorar">Explorar la comunidad</a> ·
  <a href="README.md">Read in English</a> ·
  <a href="https://github.com/poethy/Sono/issues">Reportar un error</a>
</p>

<!-- Aquí va el GIF de demostración: unos 10 s de subir → recortar → sonido → chat, guardado como docs/demo.gif -->

## Qué hace

| | |
| --- | --- |
| 🔒 **100 % en tu navegador** | Los videos, audios y grabaciones se procesan en tu dispositivo con ffmpeg.wasm. No se sube nada salvo que decidas publicarlo. |
| ✂️ **Recorta y encuadra** | Recorte cuadrado con zoom, o ajuste con bordes. Elige hasta 5 segundos en una línea de tiempo con miniaturas. |
| 🎙️ **Cualquier sonido** | El audio del video, otro archivo o tu voz con el micrófono. Volumen hasta 200 % y desvanecido opcional. |
| 📲 **Listo para WhatsApp** | Guarda un MP4 de 512×512 directo en tu galería (en iPhone, con «Guardar video»), y un WebP animado para packs clásicos. |
| 👥 **Comunidad** | Publica tus stickers, da me gusta y descarga los de otros, y ten un perfil público. |
| 🌍 **Español / English** | Toda la app, con tema claro y oscuro, en celular y computadora. |

## Cómo funciona

```mermaid
flowchart LR
  A["1 · Sube<br/>video o imagen"] --> B["2 · Recorta<br/>hasta 5 s"]
  B --> C["3 · Sonido<br/>video, archivo o micro"]
  C --> D["4 · Exporta<br/>MP4 + WebP"]
  D --> E["WhatsApp<br/>Crear sticker"]
  D -. opcional .-> F["Publicar en la<br/>comunidad de Sono"]
```

Los stickers con sonido de WhatsApp (en beta desde noviembre de 2026) **no tienen un formato de archivo ni una API públicos**: solo se crean dentro de WhatsApp a partir de un video de tu galería (*Stickers → Crear sticker → elegir un video → mantener el sonido original*), y WhatsApp conserva más o menos los primeros 5 segundos de audio. Sono prepara exactamente el video ideal para ese paso.

| Archivo | Detalles | Uso |
| --- | --- | --- |
| `sticker-con-sonido.mp4` | 512×512, ≤5 s, H.264 + AAC | Guárdalo en la galería e impórtalo con «Crear sticker» en WhatsApp |
| `sticker.webp` | WebP animado de 512×512, sin sonido, ≤500 KB (reintenta con menos calidad) | Packs de stickers clásicos y apps de stickers |

## Arquitectura

```mermaid
flowchart LR
  subgraph Navegador
    UI["App React 19<br/>landing · editor · comunidad"]
    FF["ffmpeg.wasm<br/>exporta MP4 + WebP"]
    UI --> FF
  end
  UI -- "publicar, me gusta, reportar<br/>(opcional, con sesión)" --> SB[("Supabase<br/>Auth · Postgres · Storage")]
  SB -- "explorar, perfiles" --> UI
  V["Vercel<br/>hosting estático"] -. sirve .-> UI
```

## Para desarrolladores

<details open>
<summary><b>Ejecutar en local</b></summary>

```bash
npm install
cp .env.example .env.local   # opcional: solo para las funciones de comunidad
npm run dev                  # http://localhost:5173
npm test                     # tests (constructores de comandos de ffmpeg, router)
npm run build                # sitio estático en dist/
```

Tecnologías: Vite, React 19, TypeScript, Tailwind 4, `@ffmpeg/ffmpeg` (núcleo de un solo hilo, así que no hacen falta cabeceras COOP/COEP), `react-easy-crop`, Lenis y `@supabase/supabase-js`.

Sin las variables de Supabase el editor funciona igual y las páginas de la comunidad indican que no están disponibles.
</details>

<details>
<summary><b>Configurar la comunidad (Supabase, Google, GitHub)</b></summary>

1. Crea un proyecto de Supabase y ejecuta en orden el SQL de `supabase/migrations/`. Crea perfiles, stickers, me gusta y reportes con seguridad por filas (RLS), los triggers de los contadores, el ocultado automático con tres reportes y el bucket público `stickers`.
2. Pon la URL del proyecto y la publishable key en `.env.local` (mira `.env.example`) y en las variables de entorno de tu hosting.
3. En **Authentication → URL Configuration**, pon tu dominio como Site URL y añade `https://<tu-dominio>/**` y `http://localhost:5173/**` como Redirect URLs.
4. **Google:** crea un cliente OAuth (Web) en Google Cloud con el redirect URI `https://<proyecto>.supabase.co/auth/v1/callback`, publica la pantalla de consentimiento y pega el client ID y el secreto en **Authentication → Providers → Google**.
5. **GitHub:** crea una OAuth App con la misma URL de callback y pega su client ID y secreto en **Providers → GitHub**.
6. Los enlaces por correo funcionan desde el principio; para tráfico real conecta tu propio SMTP en **Authentication → SMTP Settings**.
7. Hazte moderador: `update public.profiles set is_admin = true where username = '<tu-usuario>';` y revisa los reportes en `/admin`.
</details>

<details>
<summary><b>Mapa del código</b></summary>

| Ruta | Qué hay |
| --- | --- |
| `src/landing/` | La landing: historia fija con scroll (`Story.tsx`), pantallas del teléfono, secciones, chat de ejemplo y el zoom hacia el editor |
| `src/components/` | Editor: subida, encuadre, línea de tiempo (`RangeSlider.tsx`, con zoom para archivos largos), audio, vista previa y exportación |
| `src/lib/` | Constructores de argumentos de ffmpeg (con tests), exportación, utilidades de medios, router, compartir/descargar y tema |
| `src/community/` | Cliente de Supabase, inicio de sesión (OAuth en ventana emergente + enlaces por correo), datos, y las páginas de explorar, sticker, perfil, moderación y privacidad |
| `src/i18n/` | Textos en español e inglés por área (`landing`, `editor`, `community`, `legal`); el tipo de `en` se comprueba contra `es` |
| `supabase/migrations/` | Esquema, políticas y almacenamiento de la base de datos |
| `src/index.css` | Tokens de diseño (`paper`, `ink`, `volt`), tipografías (Bricolage Grotesque, Geist) y animaciones de la landing |
</details>

<details>
<summary><b>Desplegar</b></summary>

`dist/` es un sitio estático con reescritura SPA (`vercel.json`). Añade `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` a las variables de entorno del hosting.

`ffmpeg-core.wasm` pesa unos 32 MB: funciona en Vercel, Netlify y GitHub Pages, pero **Cloudflare Pages rechaza archivos de más de 25 MB**. Ahí carga el núcleo desde un CDN (`coreURL`/`wasmURL` en `src/lib/ffmpeg.ts`).
</details>

<details>
<summary><b>Personalizar la demo de la landing</b></summary>

- Guion del chat (en los dos idiomas): `src/landing/chatScript.ts`
- Stickers de ejemplo: `src/landing/stickers.ts`; pon los archivos en `public/stickers/` y rellena `src` (WebP animado, GIF o MP4, cuadrado de 512×512 con fondo transparente queda mejor).
</details>

## Créditos y licencia

Diseño y desarrollo: [Juan José Ospina Orozco](https://ospinaorozco.com) ([@poethy](https://github.com/poethy)).

[MIT](LICENSE). Los stickers de ejemplo en `public/stickers/` son imágenes de memes y no están cubiertos por esta licencia. Consulta la [política de privacidad](https://sonostickers.vercel.app/privacidad).

Sono no está afiliado a WhatsApp ni a Meta.
