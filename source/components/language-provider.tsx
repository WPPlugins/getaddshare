'use client'

import { usePathname } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import {
  clearBrowserCookie,
  COOKIE_CONSENT_COOKIE_NAME,
  LANGUAGE_PREFERENCE_MAX_AGE_SECONDS,
  readBrowserCookie,
  writeBrowserCookie,
} from '@/lib/cookie-consent'
import {
  detectLocaleFromAcceptLanguage,
  getLocaleDirection,
  isLocale,
  LANGUAGE_COOKIE_NAME,
  translate,
  type Locale,
} from '@/lib/i18n'

const LanguageContext = createContext<{
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (source: string, values?: Record<string, string | number>) => string
} | null>(null)

export function LanguageProvider({
  children,
  initialLocale,
}: {
  children: ReactNode
  initialLocale: Locale
}) {
  const pathname = usePathname()
  const isWordPressStudio = pathname.replace(/\/$/, '').endsWith('/wp-studio')
  const [locale, setLocaleState] = useState<Locale>(isWordPressStudio ? 'en' : initialLocale)

  useEffect(() => {
    // The WordPress Studio starts in English until its iframe handshake supplies the site locale.
    if (
      document.documentElement.dataset.getaddshareFrame === 'studio' ||
      window.location.pathname.replace(/\/$/, '').endsWith('/wp-studio') ||
      window.location.pathname.replace(/\/$/, '').endsWith('/wp-studio/index.html')
    ) {
      setLocaleState('en')
      document.documentElement.lang = 'en'
      document.documentElement.dir = 'ltr'
      return
    }

    const hasFunctionalConsent = readBrowserCookie(COOKIE_CONSENT_COOKIE_NAME) === 'all'
    const storedLocale = hasFunctionalConsent ? readBrowserCookie(LANGUAGE_COOKIE_NAME) : undefined
    const browserLocale = detectLocaleFromAcceptLanguage(
      navigator.languages?.join(',') || navigator.language,
    )
    const nextLocale = isLocale(storedLocale) ? storedLocale : browserLocale ?? initialLocale

    setLocaleState(nextLocale)
    document.documentElement.lang = nextLocale
    document.documentElement.dir = getLocaleDirection(nextLocale)
  }, [initialLocale])

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale)
    if (typeof document === 'undefined') return

    document.documentElement.lang = nextLocale
    document.documentElement.dir = getLocaleDirection(nextLocale)
    if (readBrowserCookie(COOKIE_CONSENT_COOKIE_NAME) === 'all') {
      writeBrowserCookie(
        LANGUAGE_COOKIE_NAME,
        nextLocale,
        LANGUAGE_PREFERENCE_MAX_AGE_SECONDS,
      )
    } else {
      clearBrowserCookie(LANGUAGE_COOKIE_NAME)
    }
  }, [])

  const t = useCallback(
    (source: string, values?: Record<string, string | number>) =>
      translate(locale, source, values),
    [locale],
  )

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used within LanguageProvider')
  return context
}
