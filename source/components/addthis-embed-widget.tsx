'use client'

import { ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import {
  SHARE_NETWORKS,
  getShareUrl,
  DEFAULT_PROFILE_WIDGET_OPTIONS,
  normalizeProfileUrl,
  safeExternalUrl,
  shareViaInstagram,
  type DesktopDockPosition,
  type SocialEmbedConfiguration,
  type MobileDockPosition,
  type MoreNetworkId,
  type ProfileNetworkId,
  type ShareContent,
  type ShareTarget,
  type ShareWidgetPosition,
  type ShareNetworkId,
  type WidgetAppearance,
  type WidgetOptions,
} from '@/components/addthis-model'
import { MoreShareMenu } from '@/components/more-share-menu'
import {
  getWidgetButtonClassNames,
  getWidgetButtonStyle,
  getWidgetIconClassName,
  getWidgetIconVariant,
} from '@/components/addthis-widget-styles'
import { SocialNetworkIcon } from '@/components/social-network-icon'
import { withBasePath } from '@/lib/base-path'
import { translate, type Locale } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function AddthisEmbedWidget({
  configuration,
  initialContext = null,
  locale = 'de',
  preview,
  viewportOverride,
}: {
  configuration: SocialEmbedConfiguration
  initialContext?: ShareContent | null
  locale?: Locale
  preview?: {
    viewport: 'desktop' | 'mobile'
    onShare?: (network: ShareTarget) => void | Promise<void>
  }
  viewportOverride?: 'desktop' | 'mobile'
}) {
  const t = (source: string, values?: Record<string, string | number>) =>
    translate(locale, source, values)
  const previewViewport = preview?.viewport ?? viewportOverride
  const previewShare = preview?.onShare
  const isPreview = Boolean(preview)
  const moreOpenRef = useRef(false)
  const [copied, setCopied] = useState(false)
  const [shareMessage, setShareMessage] = useState('')
  const [pageContext, setPageContext] = useState<ShareContent | null>(initialContext)
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>(previewViewport ?? 'desktop')
  const [viewportReady, setViewportReady] = useState(Boolean(previewViewport))
  const [mobileExpanded, setMobileExpanded] = useState(false)
  const [hoveredNetwork, setHoveredNetwork] = useState<ShareNetworkId | null>(null)
  const [hoveredProfile, setHoveredProfile] = useState<ProfileNetworkId | null>(null)
  const [dockFrameRect, setDockFrameRect] = useState<{
    left: number
    top: number
    width: number
    height: number
  } | null>(null)

  useEffect(() => {
    if (previewViewport) {
      setViewport(previewViewport)
      setViewportReady(true)
      return
    }

    if (initialContext || window.parent === window) {
      const mobileViewport = window.matchMedia('(max-width: 639px)')
      const coarsePointer = window.matchMedia('(pointer: coarse)')
      const updateLocalViewport = () => {
        const nextViewport = mobileViewport.matches || coarsePointer.matches ? 'mobile' : 'desktop'
        setViewport(nextViewport)
        if (nextViewport === 'desktop') setMobileExpanded(false)
      }

      updateLocalViewport()
      setViewportReady(true)
      mobileViewport.addEventListener('change', updateLocalViewport)
      coarsePointer.addEventListener('change', updateLocalViewport)
      window.addEventListener('resize', updateLocalViewport)
      return () => {
        mobileViewport.removeEventListener('change', updateLocalViewport)
        coarsePointer.removeEventListener('change', updateLocalViewport)
        window.removeEventListener('resize', updateLocalViewport)
      }
    }

    // Embedded iframe: its own width is only the dock size (~48px), so media
    // queries here would always report "mobile". The host page decides instead.
    const fallbackTimer = window.setTimeout(() => {
      const coarse = window.matchMedia('(pointer: coarse)').matches
      setViewport(window.screen.width <= 639 || coarse ? 'mobile' : 'desktop')
      setViewportReady(true)
    }, 1500)

    let parentOrigin: string | null = null
    try {
      parentOrigin = document.referrer ? new URL(document.referrer).origin : null
    } catch {
      parentOrigin = null
    }

    function receiveParentMessage(event: MessageEvent) {
      if (event.source !== window.parent || (parentOrigin && event.origin !== parentOrigin)) return
      const data = event.data as {
        type?: unknown
        title?: unknown
        description?: unknown
        url?: unknown
        viewport?: unknown
        rect?: Partial<Record<'left' | 'top' | 'width' | 'height', unknown>> | null
      } | null
      if (!data) return

      if (data.type === 'addthis:more-frame') {
        const { left, top, width, height } = data.rect ?? {}
        if (
          typeof left === 'number' &&
          typeof top === 'number' &&
          typeof width === 'number' &&
          typeof height === 'number'
        ) {
          setDockFrameRect({ left, top, width, height })
        }
        return
      }

      if (data.type === 'addthis:viewport') {
        if (data.viewport === 'mobile' || data.viewport === 'desktop') {
          window.clearTimeout(fallbackTimer)
          setViewport(data.viewport)
          setViewportReady(true)
          if (data.viewport === 'desktop') setMobileExpanded(false)
        }
        return
      }

      if (data.type !== 'addthis:page-context' || configuration.mode !== 'share') return
      const url = typeof data.url === 'string' ? safeExternalUrl(data.url) : null
      if (!url) return

      setPageContext({
        title:
          (typeof data.title === 'string' ? data.title.trim().slice(0, 120) : '') ||
          new URL(url).hostname,
        description: typeof data.description === 'string' ? data.description.trim().slice(0, 500) : '',
        url,
      })
    }

    window.addEventListener('message', receiveParentMessage)
    if (configuration.mode === 'share') {
      window.parent.postMessage({ type: 'addthis:request-context' }, parentOrigin ?? '*')
    }
    window.parent.postMessage({ type: 'addthis:request-viewport' }, parentOrigin ?? '*')

    return () => {
      window.clearTimeout(fallbackTimer)
      window.removeEventListener('message', receiveParentMessage)
    }
  }, [configuration.mode, initialContext, previewViewport])

  function notifyParentDock(expanded: boolean, isSideDock: boolean) {
    // While the more menu is open the host frame covers the viewport; resizing it would squeeze it back to the dock.
    if (moreOpenRef.current) return
    if (initialContext || window.parent === window || !isSideDock) return
    window.parent.postMessage({ type: 'addthis:dock-expand', expanded }, '*')
  }

  function notifyParentMobileDock(expanded: boolean) {
    if (initialContext || window.parent === window) return
    window.parent.postMessage({ type: 'addthis:dock-expand', expanded, mobile: true }, '*')
  }

  function notifyParentMore(open: boolean) {
    moreOpenRef.current = open
    if (!open) {
      setDockFrameRect(null)
      setHoveredNetwork(null)
    }
    if (initialContext || window.parent === window) return
    window.parent.postMessage({ type: 'addthis:more-open', open }, '*')
    if (!open) window.parent.postMessage({ type: 'addthis:dock-expand', expanded: false }, '*')
  }

  function toggleMobileDock() {
    const expanded = !mobileExpanded
    setMobileExpanded(expanded)
    notifyParentMobileDock(expanded)
  }

  function notifyParentAnalytics(eventName: 'share' | 'profile_click', channel: string) {
    if (isPreview || window.parent === window) return
    let parentOrigin: string | null = null
    try {
      parentOrigin = document.referrer ? new URL(document.referrer).origin : null
    } catch {
      parentOrigin = null
    }
    if (!parentOrigin) return
    window.parent.postMessage({ type: 'addthis:analytics-event', eventName, channel }, parentOrigin)
  }

  async function share(network: ShareTarget) {
    if (configuration.mode !== 'share' || network === 'more') return
    if (previewShare) {
      await previewShare(network)
      return
    }

    const context = pageContext
    if (!context || !safeExternalUrl(context.url)) {
      setShareMessage(t('Die Seiten-URL wird beim Einbetten automatisch erkannt.'))
      return
    }

    notifyParentAnalytics('share', network)

    if (network === 'instagram') {
      const result = await shareViaInstagram(context)
      setCopied(result === 'copied')
      const messages = {
        shared: t('Host-URL ist im Teilen-Menü enthalten. Wähle Instagram Direct, den Empfänger und bestätige den Versand.'),
        copied: t('Instagram Direct geöffnet und Host-URL kopiert. Wähle einen Chat und füge sie ein.'),
        cancelled: t('Teilen abgebrochen.'),
        unavailable: t('Instagram Direct geöffnet. Füge die Host-URL manuell in einen Chat ein.'),
      }
      setShareMessage(messages[result])
      return
    }

    if (network === 'copy') {
      try {
        await navigator.clipboard.writeText(context.url)
        setCopied(true)
        setShareMessage(t('Seitenlink kopiert.'))
      } catch {
        setCopied(false)
        setShareMessage(t('Der Seitenlink konnte nicht kopiert werden.'))
      }
      return
    }

    const shareUrl = getShareUrl(network, context)
    if (shareUrl) window.open(shareUrl, '_blank', 'noopener,noreferrer')
  }

  if (!viewportReady) return null

  if (configuration.mode === 'share') {
    const networks = SHARE_NETWORKS.filter((network) =>
      configuration.options.networks.includes(network.id),
    )
    const mobileGridTemplateColumns = getMobileGridTemplateColumns(networks.length)
    const desktopPosition = configuration.options.position.desktop
    const mobileDockAlignment = getMobileDockAlignmentClass(
      isPreview
        ? configuration.options.position.mobile
        : mobileExpanded
          ? configuration.options.position.mobile
          : 'bottom-left',
    )
    const isDesktopSideDock =
      viewport === 'desktop' &&
      (desktopPosition === 'left-center' || desktopPosition === 'right-center')
    const isHorizontalDock = viewport === 'mobile' || !isDesktopSideDock
    const isExpanded = Boolean(hoveredNetwork && configuration.options.showLabels && isDesktopSideDock)
    const desktopDockAlignment =
      desktopPosition === 'bottom-left'
        ? 'justify-start'
        : desktopPosition === 'bottom-right'
          ? 'justify-end'
          : 'justify-center'

    function hoverNetwork(network: ShareNetworkId) {
      setHoveredNetwork(network)
      if (configuration.options.showLabels && isDesktopSideDock) {
        notifyParentDock(true, isDesktopSideDock)
      }
    }

    function clearHoveredNetwork() {
      setHoveredNetwork(null)
      if (configuration.options.showLabels && isDesktopSideDock) {
        notifyParentDock(false, isDesktopSideDock)
      }
    }

    const rootPositionClass =
      initialContext && !isPreview
        ? getStandalonePreviewPositionClasses(
            configuration.options.position,
            viewport,
            mobileExpanded ? undefined : 'bottom-left',
          )
        : ''
    const rootWidthClass = isPreview
      ? 'w-full'
      : initialContext
        ? getStandalonePreviewWidthClass(configuration.options, viewport, isExpanded, mobileExpanded)
        : 'w-full'

    const networkButtons = networks.map((network) => {
      const showLabel =
        configuration.options.showLabels && viewport === 'desktop' && hoveredNetwork === network.id
      const labelPlacement = desktopPosition === 'right-center' ? 'left' : 'right'

      if (network.id === 'more') {
        return (
          <MoreShareMenu
            key={network.id}
            appearance={configuration.options}
            desktopPosition={desktopPosition}
            label={t(network.label)}
            labelPlacement={labelPlacement}
            layoutKey={dockFrameRect ? 'frame' : 'dock'}
            locale={locale}
            mobile={viewport === 'mobile'}
            onBlur={clearHoveredNetwork}
            onHover={() => hoverNetwork(network.id)}
            onOpenChange={notifyParentMore}
            onSelect={(target: MoreNetworkId) => void share(target)}
            showLabel={showLabel}
          />
        )
      }

      return (
        <ShareButton
          key={network.id}
          appearance={configuration.options}
          mobile={viewport === 'mobile'}
          copied={copied && network.id === 'copy'}
          label={t(network.label)}
          labelPlacement={labelPlacement}
          network={network.id}
          locale={locale}
          onBlur={clearHoveredNetwork}
          onHover={() => hoverNetwork(network.id)}
          onShare={share}
          showLabel={showLabel}
        />
      )
    })

    const WidgetRoot = isPreview ? 'div' : 'main'

    return (
      <WidgetRoot
        aria-label={t('Social-Media-Share-Leiste')}
        role={isPreview ? 'group' : undefined}
        className={cn(
          !isPreview && 'embedded-widget-root',
          'box-border p-2 transition-[width] duration-200',
          initialContext && !isPreview && 'fixed z-50 max-w-[calc(100vw-1.5rem)]',
          rootWidthClass,
          rootPositionClass,
          isHorizontalDock &&
            (viewport === 'mobile' && !isPreview
              ? 'overflow-hidden'
              : 'overflow-x-auto overscroll-x-contain'),
        )}
        onMouseLeave={clearHoveredNetwork}
        style={
          dockFrameRect && !isPreview && !initialContext
            ? {
                position: 'fixed',
                left: dockFrameRect.left,
                top: dockFrameRect.top,
                width: dockFrameRect.width,
                height: dockFrameRect.height,
              }
            : undefined
        }
      >
        <div
          className={cn(
            isHorizontalDock
              ? viewport === 'mobile'
                ? cn('flex w-full items-center gap-1', mobileDockAlignment)
                : isPreview
                  ? cn('flex w-full items-center gap-2', desktopDockAlignment)
                  : 'mx-auto flex w-max items-center gap-2'
              : cn(
                  'flex w-full flex-col gap-2',
                  desktopPosition === 'right-center' ? 'items-end' : 'items-start',
                ),
          )}
        >
          {viewport === 'mobile' ? (
            <MobileDockToggle
              expanded={mobileExpanded}
              locale={locale}
              mode={configuration.mode}
              onToggle={toggleMobileDock}
            >
              <div
                aria-label={t('Social-Media-Share-Leiste')}
                className="grid min-w-0"
                role="group"
                style={{
                  gap: MOBILE_GRID_GAP,
                  gridTemplateColumns: mobileGridTemplateColumns,
                }}
              >
                {networkButtons}
              </div>
            </MobileDockToggle>
          ) : (
            networkButtons
          )}
        </div>
        <span aria-live="polite" className="sr-only">
          {shareMessage}
        </span>
      </WidgetRoot>
    )
  }

  const configuredProfiles = configuration.options.profiles.filter((profile) => profile.enabled)
  const profiles =
    configuredProfiles.length > 0 ? configuredProfiles : DEFAULT_PROFILE_WIDGET_OPTIONS.profiles
  const mobileGridTemplateColumns = getMobileGridTemplateColumns(profiles.length)
  const desktopPosition = configuration.options.position.desktop
  const isDesktopSideDock =
    viewport === 'desktop' &&
    (desktopPosition === 'left-center' || desktopPosition === 'right-center')
  const isHorizontalDock = viewport === 'mobile' || !isDesktopSideDock
  const dockPosition =
    viewport === 'mobile' ? configuration.options.position.mobile : desktopPosition
  const horizontalAlignmentClass =
    dockPosition === 'bottom-left'
      ? 'mr-auto'
      : dockPosition === 'bottom-right'
        ? 'ml-auto'
        : 'mx-auto'
  const mobileDockAlignment = getMobileDockAlignmentClass(
    isPreview || mobileExpanded ? configuration.options.position.mobile : 'bottom-left',
  )
  const isExpanded = Boolean(hoveredProfile && configuration.options.showLabels && isDesktopSideDock)
  const rootPositionClass =
    initialContext && !isPreview
      ? getStandalonePreviewPositionClasses(
          configuration.options.position,
          viewport,
          mobileExpanded ? undefined : 'bottom-left',
        )
      : ''
  const rootWidthClass =
    initialContext && !isPreview
      ? getStandalonePreviewWidthClass(configuration.options, viewport, isExpanded, mobileExpanded)
      : 'w-full'

  function hoverProfile(network: ProfileNetworkId) {
    setHoveredProfile(network)
    if (configuration.options.showLabels && isDesktopSideDock) {
      notifyParentDock(true, isDesktopSideDock)
    }
  }

  function clearHoveredProfile() {
    setHoveredProfile(null)
    if (configuration.options.showLabels && isDesktopSideDock) {
      notifyParentDock(false, isDesktopSideDock)
    }
  }

  const profileButtons = profiles.map((profile) => {
    const showLabel =
      configuration.options.showLabels &&
      isDesktopSideDock &&
      hoveredProfile === profile.network

    return (
      <ProfileButton
        key={profile.network}
        appearance={configuration.options}
        mobile={viewport === 'mobile'}
        label={profile.label}
        labelPlacement={desktopPosition === 'right-center' ? 'left' : 'right'}
        network={profile.network}
        locale={locale}
        onBlur={clearHoveredProfile}
        onClick={() => notifyParentAnalytics('profile_click', profile.network)}
        onHover={() => hoverProfile(profile.network)}
        showLabel={showLabel}
        url={profile.url}
      />
    )
  })

  const ProfileRoot = isPreview ? 'div' : 'main'

  return (
    <ProfileRoot
      aria-label={t('Social-Media-Profil-Links')}
      role={isPreview ? 'group' : undefined}
      className={cn(
        !isPreview && 'embedded-widget-root',
        'box-border p-2 transition-[width] duration-200',
        initialContext && !isPreview && 'fixed z-50 max-w-[calc(100vw-1.5rem)]',
        rootWidthClass,
        rootPositionClass,
        isHorizontalDock &&
          (viewport === 'mobile' ? 'overflow-hidden' : 'overflow-x-auto overscroll-x-contain'),
      )}
      onMouseLeave={clearHoveredProfile}
    >
      <div
        aria-label={t('Direkte Links zu Social-Media-Profilen')}
        className={cn(
          isHorizontalDock
            ? viewport === 'mobile'
              ? cn('flex w-full items-center gap-1', mobileDockAlignment)
              : cn('flex w-max items-center gap-2', horizontalAlignmentClass)
            : cn(
                'flex w-full flex-col gap-2',
                desktopPosition === 'right-center' ? 'items-end' : 'items-start',
              ),
        )}
        role="group"
      >
        {viewport === 'mobile' ? (
          <MobileDockToggle
            expanded={mobileExpanded}
            locale={locale}
            mode="profile"
            onToggle={toggleMobileDock}
          >
            <div
              aria-label={t('Direkte Links zu Social-Media-Profilen')}
              className="grid min-w-0"
              role="group"
              style={{
                gap: MOBILE_GRID_GAP,
                gridTemplateColumns: mobileGridTemplateColumns,
              }}
            >
              {profileButtons}
            </div>
          </MobileDockToggle>
        ) : (
          profileButtons
        )}
      </div>
    </ProfileRoot>
  )
}

const MOBILE_LOGO_SIZE = 56
const MOBILE_DOCK_GAP = 8
const MOBILE_PROMPT_WIDTH = 240
const MOBILE_BUBBLE_PADDING = 6
const MOBILE_GRID_GAP = 3
const MOBILE_GRID_MAX_SIZE = 44

function getMobileGridTemplateColumns(itemCount: number) {
  return `repeat(${Math.max(1, itemCount)}, minmax(0, ${MOBILE_GRID_MAX_SIZE}px))`
}

function getStandalonePreviewWidthClass(
  options: Pick<WidgetOptions, 'position'>,
  viewport: 'desktop' | 'mobile',
  expanded: boolean,
  mobileExpanded: boolean,
) {
  if (viewport === 'mobile') {
    return mobileExpanded
      ? 'w-[calc(100vw-1rem)]'
      : 'w-[min(320px,calc(100vw-1rem))]'
  }

  const isSideDock =
    options.position.desktop === 'left-center' || options.position.desktop === 'right-center'
  if (isSideDock) return expanded ? 'w-[208px]' : 'w-[56px]'
  return 'w-[calc(100vw-2.5rem)] max-w-[560px]'
}

function getStandalonePreviewPositionClasses(
  position: ShareWidgetPosition,
  viewport: 'desktop' | 'mobile',
  mobilePosition?: MobileDockPosition,
) {
  const mobilePositions: Record<MobileDockPosition, string> = {
    'bottom-left': 'bottom-3 left-3 right-auto top-auto translate-x-0 translate-y-0',
    'bottom-center': 'bottom-3 left-1/2 right-auto top-auto -translate-x-1/2 translate-y-0',
    'bottom-right': 'bottom-3 right-3 left-auto top-auto translate-x-0 translate-y-0',
  }
  const desktopPositions: Record<DesktopDockPosition, string> = {
    'left-center': 'bottom-auto left-4 right-auto top-1/2 translate-x-0 -translate-y-1/2',
    'right-center': 'bottom-auto left-auto right-4 top-1/2 translate-x-0 -translate-y-1/2',
    'bottom-left': 'bottom-4 left-4 right-auto top-auto translate-x-0 translate-y-0',
    'bottom-center': 'bottom-4 left-1/2 right-auto top-auto -translate-x-1/2 translate-y-0',
    'bottom-right': 'bottom-4 right-4 left-auto top-auto translate-x-0 translate-y-0',
  }

  return viewport === 'mobile'
    ? mobilePositions[mobilePosition ?? position.mobile]
    : desktopPositions[position.desktop]
}

function getMobileDockAlignmentClass(position: MobileDockPosition) {
  return position === 'bottom-left'
    ? 'justify-start'
    : position === 'bottom-right'
      ? 'justify-end'
      : 'justify-center'
}

function MobileDockToggle({
  expanded,
  locale,
  mode,
  onToggle,
  children,
}: {
  expanded: boolean
  locale: Locale
  mode: 'share' | 'profile'
  onToggle: () => void
  children: ReactNode
}) {
  const label = translate(locale, expanded ? 'Leiste schließen' : 'Leiste öffnen')
  const [logoFailed, setLogoFailed] = useState(false)
  const prompts = (
    mode === 'share'
      ? ['Jetzt teilen', 'Mit Freunden teilen', 'Beitrag teilen']
      : ['Profile entdecken', 'Folge uns', 'Unsere Profile']
  ).map((phrase) => translate(locale, phrase))

  return (
    <div className="flex w-full min-w-0 items-center" style={{ gap: MOBILE_DOCK_GAP }}>
      <button
        aria-expanded={expanded}
        aria-label={label}
        className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border px-0 shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={onToggle}
        style={{ width: MOBILE_LOGO_SIZE, height: MOBILE_LOGO_SIZE, backgroundColor: '#fff' }}
        type="button"
      >
        {logoFailed ? (
          <span
            aria-hidden="true"
            className="select-none font-sans text-3xl font-extrabold leading-none text-primary"
          >
            G+
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            aria-hidden="true"
            className="block h-11 w-auto select-none"
            decoding="sync"
            draggable={false}
            fetchPriority="high"
            loading="eager"
            onError={() => setLogoFailed(true)}
            src={withBasePath('/images/getaddshare-g-plus.webp')}
          />
        )}
      </button>
      {expanded ? (
        <div
          className="relative flex min-w-0 shrink items-center rounded-2xl border border-border bg-card shadow-sm"
          style={{ padding: MOBILE_BUBBLE_PADDING }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-1.5 top-1/2 size-3 -translate-y-1/2 rotate-45 border-b border-l border-border bg-card"
          />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
      ) : (
        <button
          aria-expanded={expanded}
          aria-label={`${translate(locale, mode === 'share' ? 'Jetzt teilen' : 'Profile entdecken')}, ${label}`}
          className="relative inline-flex h-14 min-w-0 flex-1 items-center gap-2 rounded-2xl border border-border bg-card px-4 text-lg font-semibold text-card-foreground shadow-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={onToggle}
          style={{ maxWidth: MOBILE_PROMPT_WIDTH }}
          type="button"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-1.5 top-1/2 size-3 -translate-y-1/2 rotate-45 border-b border-l border-border bg-card"
          />
          <span aria-hidden="true" className="relative grid h-8 min-w-0 flex-1 items-center overflow-hidden">
            {prompts.map((phrase, index) => (
              <span
                key={phrase}
                className="getaddshare-prompt-cycle absolute inset-0 flex items-center truncate"
                style={{ animationDelay: `${index * 3}s` }}
              >
                {phrase}
              </span>
            ))}
          </span>
          <ChevronRight aria-hidden="true" className="size-6 shrink-0 text-muted-foreground" />
        </button>
      )}
    </div>
  )
}

function ShareButton({
  appearance,
  mobile,
  label,
  labelPlacement,
  locale,
  network,
  onShare,
  onHover,
  onBlur,
  copied,
  showLabel,
}: {
  appearance: WidgetAppearance
  mobile: boolean
  label: string
  labelPlacement: 'left' | 'right'
  locale: Locale
  network: ShareNetworkId
  onShare: (network: ShareNetworkId) => void
  onHover: () => void
  onBlur: () => void
  copied: boolean
  showLabel: boolean
}) {

  const t = (source: string, values?: Record<string, string | number>) =>
    translate(locale, source, values)

  return (
    <button
      aria-label={
        copied
          ? t('Seitenlink kopiert')
          : network === 'instagram'
            ? t('Mit Instagram teilen')
            : t('Beitrag über {label} teilen', { label })
      }
      className={cn(
        getWidgetButtonClassNames(appearance, showLabel, mobile),
        showLabel && labelPlacement === 'left' && 'flex-row-reverse',
        'shrink-0',
      )}
      onBlur={onBlur}
      onClick={() => onShare(network)}
      onFocus={onHover}
      onMouseEnter={onHover}
      style={getWidgetButtonStyle(appearance, network)}
      type="button"
    >
      <SocialNetworkIcon
        className={getWidgetIconClassName(appearance, mobile)}
        network={network}
        variant={getWidgetIconVariant(appearance)}
      />
      {showLabel && <span className="whitespace-nowrap">{copied ? t('Kopiert') : label}</span>}
    </button>
  )
}

function ProfileButton({
  appearance,
  mobile,
  label,
  labelPlacement,
  locale,
  network,
  onClick,
  onHover,
  onBlur,
  showLabel,
  url,
}: {
  appearance: WidgetAppearance
  mobile: boolean
  label: string
  labelPlacement: 'left' | 'right'
  locale: Locale
  network: ProfileNetworkId
  onClick: () => void
  onHover: () => void
  onBlur: () => void
  showLabel: boolean
  url: string
}) {
  const t = (source: string, values?: Record<string, string | number>) =>
    translate(locale, source, values)
  const href = normalizeProfileUrl(url)
  const buttonStyle = getWidgetButtonStyle(appearance, network)
  const className = cn(
    getWidgetButtonClassNames(appearance, showLabel, mobile),
    showLabel && labelPlacement === 'left' && 'flex-row-reverse',
    'shrink-0',
  )
  const content = (
    <>
      <SocialNetworkIcon
        className={getWidgetIconClassName(appearance, mobile)}
        network={network}
        variant={getWidgetIconVariant(appearance)}
      />
      {showLabel && <span className="whitespace-nowrap">{label}</span>}
    </>
  )

  if (!href) {
    return (
      <button
        aria-label={t('{label}: gültige Profil-URL fehlt', { label })}
        className={cn(className, 'cursor-not-allowed opacity-50')}
        disabled
        onBlur={onBlur}
        onFocus={onHover}
        onMouseEnter={onHover}
        style={buttonStyle}
        type="button"
      >
        {content}
      </button>
    )
  }

  return (
    <a
      aria-label={t('{label}-Profil öffnen', { label })}
      className={className}
      href={href}
      onBlur={onBlur}
      onClick={onClick}
      onFocus={onHover}
      onMouseEnter={onHover}
      rel="noreferrer noopener"
      style={buttonStyle}
      target="_blank"
      title={label}
    >
      {content}
    </a>
  )
}
