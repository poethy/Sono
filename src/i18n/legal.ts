/** Privacy policy texts. Keep in sync with what the app actually stores (src/community, supabase/migrations). */

interface Section {
  title: string
  paragraphs: string[]
}

const es = {
  title: 'Política de privacidad',
  updated: 'Última actualización: 29 de noviembre de 2026',
  intro:
    'Sono es una web para crear stickers con sonido para WhatsApp, hecha por Juan José Ospina Orozco. Esta página explica qué datos se usan, dónde se guardan y qué puedes hacer con ellos.',
  sections: [
    {
      title: 'Lo que se queda en tu dispositivo',
      paragraphs: [
        'Los videos, imágenes, audios y grabaciones que usas en el editor se procesan dentro de tu navegador. No se suben a ningún servidor ni los vemos nosotros.',
        'Crear y descargar stickers no requiere cuenta.',
      ],
    },
    {
      title: 'Si inicias sesión',
      paragraphs: [
        'Para publicar stickers, dar me gusta o tener un perfil necesitas una cuenta. Puedes entrar con Google, con GitHub o con un enlace enviado a tu correo.',
        'Guardamos tu correo electrónico, el nombre y la foto de perfil que nos da Google o GitHub, y el identificador de tu cuenta en ese servicio. También el nombre de usuario, el nombre y la bio que pongas en tu perfil.',
        'Tu correo no se muestra a nadie. Tu nombre de usuario, nombre, foto y bio son públicos en tu perfil.',
      ],
    },
    {
      title: 'Lo que publicas',
      paragraphs: [
        'Cuando publicas un sticker se suben su video (MP4) y su imagen (WebP) junto con el título que le pongas. Todo eso es público: cualquiera puede verlo, escucharlo y descargarlo.',
        'Guardamos qué stickers te gustan y los reportes que envías, para contar los me gusta y moderar el contenido. Los reportes no se muestran a otros usuarios.',
        'Solo publiques contenido que tengas derecho a compartir. Los stickers con tres reportes se ocultan hasta que la moderación los revise, y podemos retirar cualquier contenido que infrinja derechos o sea ofensivo.',
      ],
    },
    {
      title: 'Servicios que usamos',
      paragraphs: [
        'Supabase guarda las cuentas, los perfiles y los stickers publicados, en servidores de Estados Unidos.',
        'Vercel aloja la web y, como cualquier servidor, registra datos técnicos de las visitas, como la dirección IP.',
        'Google y GitHub gestionan el inicio de sesión cuando eliges esas opciones. Las fuentes tipográficas se cargan desde Google Fonts.',
        'No usamos publicidad ni herramientas de analítica o seguimiento.',
      ],
    },
    {
      title: 'Almacenamiento en tu navegador',
      paragraphs: [
        'Guardamos en tu navegador tu sesión (si inicias sesión) y tus preferencias de idioma y de tema claro u oscuro. No usamos cookies de terceros.',
      ],
    },
    {
      title: 'Tus opciones',
      paragraphs: [
        'Puedes editar tu perfil y borrar tus stickers publicados cuando quieras desde la web.',
        'Si quieres borrar tu cuenta y todos tus datos, o tienes cualquier pregunta sobre esta política, escríbenos abriendo una incidencia en el repositorio de Sono en GitHub.',
      ],
    },
    {
      title: 'Menores',
      paragraphs: ['Sono no está pensado para menores de 13 años, que no deben crear una cuenta.'],
    },
    {
      title: 'Cambios',
      paragraphs: ['Si cambiamos esta política, actualizaremos esta página y su fecha.'],
    },
  ] as Section[],
  contact: 'Abrir una incidencia en GitHub',
  back: '← Volver a Sono',
}

const en: typeof es = {
  title: 'Privacy policy',
  updated: 'Last updated: November 29, 2026',
  intro:
    'Sono is a website for making WhatsApp stickers with sound, built by Juan José Ospina Orozco. This page explains what data is used, where it is stored and what you can do about it.',
  sections: [
    {
      title: 'What stays on your device',
      paragraphs: [
        'The videos, images, audio and recordings you use in the editor are processed inside your browser. They are not uploaded to any server and we never see them.',
        'Creating and downloading stickers does not require an account.',
      ],
    },
    {
      title: 'If you sign in',
      paragraphs: [
        'You need an account to publish stickers, like them or have a profile. You can sign in with Google, with GitHub or with a link sent to your email.',
        'We store your email address, the name and profile picture Google or GitHub give us, and your account identifier on that service. Also the username, name and bio you set on your profile.',
        'Your email is never shown to anyone. Your username, name, picture and bio are public on your profile.',
      ],
    },
    {
      title: 'What you publish',
      paragraphs: [
        'When you publish a sticker, its video (MP4) and image (WebP) are uploaded together with the title you give it. All of it is public: anyone can see, play and download it.',
        'We store which stickers you like and the reports you send, to count likes and moderate content. Reports are not shown to other users.',
        'Only publish content you have the right to share. Stickers with three reports are hidden until moderators review them, and we may remove any content that infringes rights or is offensive.',
      ],
    },
    {
      title: 'Services we use',
      paragraphs: [
        'Supabase stores accounts, profiles and published stickers, on servers in the United States.',
        'Vercel hosts the website and, like any server, logs technical data about visits such as IP addresses.',
        'Google and GitHub handle sign-in when you choose those options. Fonts are loaded from Google Fonts.',
        'We do not use advertising or analytics or tracking tools.',
      ],
    },
    {
      title: 'Storage in your browser',
      paragraphs: [
        'We store your session (if you sign in) and your language and light/dark theme preferences in your browser. We do not use third-party cookies.',
      ],
    },
    {
      title: 'Your choices',
      paragraphs: [
        'You can edit your profile and delete your published stickers at any time on the website.',
        'If you want to delete your account and all your data, or have any question about this policy, contact us by opening an issue on the Sono repository on GitHub.',
      ],
    },
    {
      title: 'Children',
      paragraphs: ['Sono is not intended for children under 13, who must not create an account.'],
    },
    {
      title: 'Changes',
      paragraphs: ['If we change this policy, we will update this page and its date.'],
    },
  ],
  contact: 'Open an issue on GitHub',
  back: '← Back to Sono',
}

export const legalText = { es, en }
