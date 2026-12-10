export const COOKIE_CONSENT_COOKIE_NAME = 'getaddshare-cookie-consent'
export const COOKIE_CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180
export const LANGUAGE_PREFERENCE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

export type CookieConsentChoice = 'necessary' | 'all'

export function isCookieConsentChoice(value: string | undefined): value is CookieConsentChoice {
  return value === 'necessary' || value === 'all'
}

export function readBrowserCookie(name: string, cookieString = document.cookie) {
  const prefix = `${encodeURIComponent(name)}=`
  const entry = cookieString
    .split(';')
    .map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(prefix))

  if (!entry) return undefined

  try {
    return decodeURIComponent(entry.slice(prefix.length))
  } catch {
    return undefined
  }
}

export function writeBrowserCookie(name: string, value: string, maxAge: number) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`
}

export function clearBrowserCookie(name: string) {
  writeBrowserCookie(name, '', 0)
}
