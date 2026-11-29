/** Helpers to get a sticker MP4 into the phone's gallery (where WhatsApp's "Create sticker" looks). */

export function canShareFile(file: File) {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/** iPhone/iPad, including iPadOS which reports itself as a Mac. */
export const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export const isAndroid = () => /Android/i.test(navigator.userAgent)

export type Platform = 'ios-share' | 'ios' | 'android' | 'desktop'

/**
 * - iPhone: a download goes to the Files app, not Photos. The share sheet's "Save Video" puts it
 *   in Photos directly, so sharing is the main action when supported.
 * - Android: downloads land in the Downloads folder, which gallery apps already show.
 */
export function detectPlatform(file: File): Platform {
  if (isIOS()) return canShareFile(file) ? 'ios-share' : 'ios'
  if (isAndroid()) return 'android'
  return 'desktop'
}

export const shareFile = (file: File) => navigator.share({ files: [file] }).catch(() => undefined)

/** Saves a blob through a temporary link (works for blobs from any origin). */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
