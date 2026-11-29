export interface Member {
  name: string
  /** Name colour, like group chats colour each sender. */
  color: string
}

export const ME = 'me'

export const MEMBERS: Record<string, Member> = {
  vale: { name: 'Vale', color: '#53bdeb' },
  andres: { name: 'Andrés', color: '#ff8a65' },
  caro: { name: 'Caro', color: '#c792ea' },
  mateo: { name: 'Mateo', color: '#06cf9c' },
}

import type { Lang } from '../i18n'

export const GROUP_NAMES: Record<Lang, string> = { es: 'Los del parche 🔥', en: 'The crew 🔥' }

export type ScriptLine =
  | { from: string; text: string }
  | { from: string; sticker: string }

/**
 * Plays in a loop. Each meme sticker comes right after the line it reacts to:
 * hola → the friend who disappeared shows up, cansao → tired after work,
 * todoBien → calm dog in front of an explosion (the cook who almost burned the kitchen),
 * confundido → the pineapple-pizza question, feliz → good news.
 */
const SCRIPT_ES: ScriptLine[] = [
  { from: 'vale', text: '¿Ya vieron que ahora los stickers pueden tener sonido? 😳' },
  { from: 'andres', text: 'Ahora sí se dañó este grupo' },
  { from: 'caro', text: '¿Y Mateo? Lleva 3 días sin hablar' },
  { from: 'mateo', sticker: 'hola' },
  { from: 'caro', text: 'Volvió el desaparecido 😂' },
  { from: 'vale', text: 'Bueno, ¿el viernes qué? ¿Salimos?' },
  { from: 'mateo', sticker: 'feliz' },
  { from: 'andres', text: 'Yo voy, pero salgo del trabajo muerto' },
  { from: 'andres', sticker: 'cansao' },
  { from: ME, text: 'Tranquilos, yo cocino 👨‍🍳' },
  { from: 'vale', text: 'La última vez que cocinaste casi se quema la cocina' },
  { from: ME, sticker: 'todoBien' },
  { from: 'caro', sticker: 'risa' },
  { from: 'mateo', text: '¿Y si mejor pedimos pizza? 🍕' },
  { from: 'andres', text: '¿Con piña o pizza de verdad?' },
  { from: 'mateo', sticker: 'confundido' },
  { from: 'vale', text: 'No empiecen otra vez con la piña' },
  { from: 'vale', sticker: 'llorar' },
  { from: 'caro', text: '¿Cómo hicieron esos stickers con sonido?' },
  { from: ME, text: 'Con Sono: subí el video, lo recorté y listo' },
  { from: 'caro', sticker: 'ojos' },
  { from: 'andres', text: 'Confirmo: viernes 8pm donde mí 🏠' },
  { from: 'vale', sticker: 'fiesta' },
  { from: 'mateo', sticker: 'feliz' },
]

/** Same conversation in English, with each sticker after the line it reacts to. */
const SCRIPT_EN: ScriptLine[] = [
  { from: 'vale', text: 'Did you see stickers can have sound now? 😳' },
  { from: 'andres', text: 'This group is officially ruined' },
  { from: 'caro', text: "Where's Mateo? He's been quiet for 3 days" },
  { from: 'mateo', sticker: 'hola' },
  { from: 'caro', text: 'The ghost is back 😂' },
  { from: 'vale', text: 'So, Friday? Are we going out?' },
  { from: 'mateo', sticker: 'feliz' },
  { from: 'andres', text: "I'm in, but I'll be dead after work" },
  { from: 'andres', sticker: 'cansao' },
  { from: ME, text: "Relax, I'll cook 👨‍🍳" },
  { from: 'vale', text: 'Last time you cooked you almost set the kitchen on fire' },
  { from: ME, sticker: 'todoBien' },
  { from: 'caro', sticker: 'risa' },
  { from: 'mateo', text: 'Or we could just order pizza? 🍕' },
  { from: 'andres', text: 'With pineapple or real pizza?' },
  { from: 'mateo', sticker: 'confundido' },
  { from: 'vale', text: "Don't start with the pineapple again" },
  { from: 'vale', sticker: 'llorar' },
  { from: 'caro', text: 'How did you make those stickers with sound?' },
  { from: ME, text: 'With Sono: uploaded the video, trimmed it, done' },
  { from: 'caro', sticker: 'ojos' },
  { from: 'andres', text: 'Confirmed: Friday 8pm at my place 🏠' },
  { from: 'vale', sticker: 'fiesta' },
  { from: 'mateo', sticker: 'feliz' },
]

export const SCRIPTS: Record<Lang, ScriptLine[]> = { es: SCRIPT_ES, en: SCRIPT_EN }

/** Messages already on screen when the page opens, so the chat never starts empty. */
export const INITIAL_COUNT = 5
