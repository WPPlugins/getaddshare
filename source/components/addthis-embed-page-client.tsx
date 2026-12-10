'use client'

import { useSyncExternalStore } from 'react'

import { AddthisEmbedWidget } from '@/components/addthis-embed-widget'
import { ContactWidget } from '@/components/contact-widget'
import { contactPositionParam, parseContactOptions } from '@/components/contact-form-model'
import {
  DEFAULT_PROFILE_WIDGET_OPTIONS,
  DEFAULT_WIDGET_OPTIONS,
  FOLLOW_NETWORKS,
  SHARE_NETWORKS,
  normalizeProfileUrl,
  safeExternalUrl,
  type DesktopDockPosition,
  type SocialEmbedConfiguration,
  type MobileDockPosition,
  type ProfileLink,
  type ProfileNetworkId,
  type ProfileWidgetOptions,
  type ShareContent,
  type ShareNetworkId,
  type WidgetAppearance,
  type WidgetLayout,
  type WidgetMode,
  type WidgetOptions,
  type WidgetShape,
  type WidgetSize,
  type WidgetStyle,
} from '@/components/addthis-model'
import { getLocaleDirection, isLocale, type Locale } from '@/lib/i18n'

type QueryParams = {
  get(name: string): string | null
}

function limitedValue(value: string | null, fallback: string, maxLength: number) {
  const result = (value ?? '').slice(0, maxLength).trim()
  return result || fallback
}

function parseAppearance(params: QueryParams): WidgetAppearance {
  const layout: WidgetLayout = params.get('layout') === 'vertical' ? 'vertical' : 'horizontal'
  const sizeValue = params.get('size')
  const size: WidgetSize = sizeValue === 'small' || sizeValue === 'large' ? sizeValue : 'medium'
  const styleValue = params.get('style')
  const style: WidgetStyle =
    styleValue === 'brand' || styleValue === 'filled' || styleValue === 'minimal'
      ? styleValue
      : 'outline'
  const shapeValue = params.get('shape')
  const shape: WidgetShape =
    shapeValue === 'circle' || shapeValue === 'square' ? shapeValue : 'rounded'
  const iconColor = params.get('icon-color') === 'mono' ? 'mono' : 'brand'
  const showLabels = params.get('labels') === null || params.get('labels') === 'true'

  return { layout, size, style, shape, iconColor, showLabels }
}

function parseShareNetworks(value: string | null): ShareNetworkId[] {
  if (value === null) return DEFAULT_WIDGET_OPTIONS.networks
  const requested = new Set(value.split(','))
  return SHARE_NETWORKS.filter((network) => requested.has(network.id)).map((network) => network.id)
}

function parseDesktopDockPosition(value: string | null): DesktopDockPosition {
  const allowedPositions: DesktopDockPosition[] = [
    'left-center',
    'right-center',
    'bottom-left',
    'bottom-center',
    'bottom-right',
  ]
  return (
    allowedPositions.find((position) => position === value) ??
    DEFAULT_WIDGET_OPTIONS.position.desktop
  )
}

function parseMobileDockPosition(value: string | null): MobileDockPosition {
  const allowedPositions: MobileDockPosition[] = ['bottom-left', 'bottom-center', 'bottom-right']
  return (
    allowedPositions.find((position) => position === value) ??
    DEFAULT_WIDGET_OPTIONS.position.mobile
  )
}

function parseProfiles(value: string | null): ProfileLink[] {
  if (value === null) return DEFAULT_PROFILE_WIDGET_OPTIONS.profiles

  try {
    const parsed: unknown = JSON.parse(value.slice(0, 10000))
    if (!Array.isArray(parsed)) return []

    const profiles: ProfileLink[] = []
    for (const item of parsed.slice(0, FOLLOW_NETWORKS.length)) {
      if (typeof item !== 'object' || item === null) continue
      const candidate = item as Record<string, unknown>
      const network = FOLLOW_NETWORKS.find((available) => available.id === candidate.network)
      if (!network) continue
      const url = typeof candidate.url === 'string' ? normalizeProfileUrl(candidate.url) : null

      const label = typeof candidate.label === 'string' ? candidate.label.trim().slice(0, 40) : ''
      profiles.push({
        network: network.id as ProfileNetworkId,
        label: label || network.label,
        url: url ?? '',
        enabled: true,
      })
    }
    return profiles
  } catch {
    return []
  }
}

function parsePreviewContext(params: QueryParams): ShareContent | null {
  if (params.get('preview') !== 'true') return null

  const url = safeExternalUrl(params.get('previewUrl') ?? '')
  if (!url) return null

  return {
    title: limitedValue(params.get('previewTitle'), new URL(url).hostname, 120),
    description: limitedValue(params.get('previewDescription'), '', 240),
    url,
  }
}

function subscribeToLocation(callback: () => void) {
  window.addEventListener('popstate', callback)
  return () => window.removeEventListener('popstate', callback)
}

function getLocationSearch() {
  return window.location.search
}

function getServerLocationSearch() {
  return null
}

export function AddthisEmbedPageClient() {
  const search = useSyncExternalStore(subscribeToLocation, getLocationSearch, getServerLocationSearch)
  if (search === null) return null
  const params = new URLSearchParams(search)
  const requestedLocale = params.get('lang') ?? ''
  const locale: Locale = isLocale(requestedLocale) ? requestedLocale : 'de'
  const requestedViewport = params.get('viewport')
  const viewportOverride =
    requestedViewport === 'desktop' || requestedViewport === 'mobile'
      ? requestedViewport
      : undefined
  const requestedMode = params.get('mode')
  const mode: WidgetMode =
    requestedMode === 'follow' ? 'follow' : requestedMode === 'contact' ? 'contact' : 'share'
  const scriptFontClassForContact =
    locale === 'ar'
      ? 'font-script-arabic'
      : locale === 'zh'
        ? 'font-script-cjk-sc'
        : locale === 'ja' || locale === 'ru'
          ? 'font-script-cjk-jp'
          : ''

  if (mode === 'contact') {
    const contactOptions = parseContactOptions(params.get('contact'), {
      desktop: contactPositionParam(params.get('desktop-position'), 'bottom-right'),
      mobile: contactPositionParam(params.get('mobile-position'), 'bottom-right'),
    })
    return (
      <div
        className={`embedded-widget-root ${scriptFontClassForContact}`.trim()}
        dir={getLocaleDirection(locale)}
        lang={locale}
      >
        <ContactWidget locale={locale} options={contactOptions} />
      </div>
    )
  }

  const appearance = parseAppearance(params)
  const initialContext = mode === 'share' ? parsePreviewContext(params) : null
  let configuration: SocialEmbedConfiguration

  if (mode === 'follow') {
    const options: ProfileWidgetOptions = {
      ...appearance,
      profiles: parseProfiles(params.get('profiles')),
      title: '',
      description: '',
      position: {
        desktop: parseDesktopDockPosition(params.get('desktop-position')),
        mobile: parseMobileDockPosition(params.get('mobile-position')),
      },
    }
    configuration = { mode, options }
  } else {
    const options: WidgetOptions = {
      ...appearance,
      networks: parseShareNetworks(params.get('networks')),
      position: {
        desktop: parseDesktopDockPosition(params.get('desktop-position')),
        mobile: parseMobileDockPosition(params.get('mobile-position')),
      },
    }
    configuration = { mode, options }
  }

  const scriptFontClass =
    locale === 'ar'
      ? 'font-script-arabic'
      : locale === 'zh'
        ? 'font-script-cjk-sc'
        : locale === 'ja' || locale === 'ru'
          ? 'font-script-cjk-jp'
          : ''

  return (
    <div className={scriptFontClass} dir={getLocaleDirection(locale)} lang={locale}>
      <AddthisEmbedWidget
        configuration={configuration}
        initialContext={initialContext}
        locale={locale}
        viewportOverride={viewportOverride}
      />
    </div>
  )
}
