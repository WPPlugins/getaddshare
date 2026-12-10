import { serializeContactOptions, type ContactOptions } from '@/components/contact-form-model'
import { translate, type Locale } from '@/lib/i18n'

export const SHARE_NETWORKS = [
  { id: 'facebook', label: 'Facebook' },
  { id: 'x', label: 'X' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'pinterest', label: 'Pinterest' },
  { id: 'telegram', label: 'Telegram' },
  { id: 'email', label: 'E-Mail' },
  { id: 'copy', label: 'Link kopieren' },
  { id: 'more', label: 'Mehr' },
] as const

export const MORE_SHARE_NETWORKS = [
  { id: 'threads', label: 'Threads' },
  { id: 'bluesky', label: 'Bluesky' },
  { id: 'reddit', label: 'Reddit' },
  { id: 'tumblr', label: 'Tumblr' },
  { id: 'flipboard', label: 'Flipboard' },
  { id: 'xing', label: 'XING' },
  { id: 'vk', label: 'VK' },
  { id: 'line', label: 'LINE' },
  { id: 'hackernews', label: 'Hacker News' },
  { id: 'sms', label: 'SMS' },
] as const

export const FOLLOW_NETWORKS = [
  { id: 'instagram', label: 'Instagram', defaultUrl: '' },
  { id: 'tiktok', label: 'TikTok', defaultUrl: '' },
  { id: 'youtube', label: 'YouTube', defaultUrl: '' },
  { id: 'facebook', label: 'Facebook', defaultUrl: '' },
  { id: 'x', label: 'X', defaultUrl: '' },
  { id: 'linkedin', label: 'LinkedIn', defaultUrl: '' },
  { id: 'whatsapp', label: 'WhatsApp', defaultUrl: '' },
  { id: 'pinterest', label: 'Pinterest', defaultUrl: '' },
  { id: 'telegram', label: 'Telegram', defaultUrl: '' },
  { id: 'threads', label: 'Threads', defaultUrl: '' },
  { id: 'bluesky', label: 'Bluesky', defaultUrl: '' },
] as const

export type ShareNetworkId = (typeof SHARE_NETWORKS)[number]['id']
export type ProfileNetworkId = (typeof FOLLOW_NETWORKS)[number]['id']
export type MoreNetworkId = (typeof MORE_SHARE_NETWORKS)[number]['id']
export type ShareTarget = ShareNetworkId | MoreNetworkId
export type SocialNetworkId = ShareNetworkId | ProfileNetworkId | MoreNetworkId
export type WidgetMode = 'share' | 'follow' | 'contact'
export type EmbedFormat = 'javascript' | 'iframe' | 'webcomponent'
export type WidgetLayout = 'horizontal' | 'vertical'
export type WidgetSize = 'small' | 'medium' | 'large'
export type WidgetStyle = 'brand' | 'filled' | 'outline' | 'minimal'
export type WidgetShape = 'rounded' | 'circle' | 'square'
export type WidgetIconColor = 'brand' | 'mono'
export type DesktopDockPosition =
  | 'left-center'
  | 'right-center'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
export type MobileDockPosition = 'bottom-left' | 'bottom-center' | 'bottom-right'

export type ShareWidgetPosition = {
  desktop: DesktopDockPosition
  mobile: MobileDockPosition
}

export type WidgetAppearance = {
  layout: WidgetLayout
  size: WidgetSize
  style: WidgetStyle
  shape: WidgetShape
  iconColor: WidgetIconColor
  showLabels: boolean
}

export type WidgetOptions = WidgetAppearance & {
  networks: ShareNetworkId[]
  position: ShareWidgetPosition
}

export type ProfileLink = {
  network: ProfileNetworkId
  label: string
  url: string
  enabled: boolean
}

export type ProfileWidgetOptions = WidgetAppearance & {
  profiles: ProfileLink[]
  title: string
  description: string
  position: ShareWidgetPosition
}

export type ShareContent = {
  title: string
  description: string
  url: string
}

export type SocialEmbedConfiguration =
  | { mode: 'share'; options: WidgetOptions }
  | { mode: 'follow'; options: ProfileWidgetOptions }

export type EmbedConfiguration = (
  | SocialEmbedConfiguration
  | { mode: 'contact'; options: ContactOptions }
) & { analyticsEndpoint?: string }

export const DEFAULT_WIDGET_OPTIONS: WidgetOptions = {
  networks: ['facebook', 'x', 'linkedin', 'whatsapp', 'instagram', 'email', 'copy', 'more'],
  position: { desktop: 'right-center', mobile: 'bottom-center' },
  layout: 'horizontal',
  size: 'medium',
  style: 'outline',
  shape: 'rounded',
  iconColor: 'brand',
  showLabels: true,
}

export const DEFAULT_PROFILE_WIDGET_OPTIONS: ProfileWidgetOptions = {
  profiles: [
    { network: 'instagram', label: 'Instagram', url: '', enabled: true },
    { network: 'tiktok', label: 'TikTok', url: '', enabled: true },
    { network: 'youtube', label: 'YouTube', url: '', enabled: true },
    { network: 'facebook', label: 'Facebook', url: '', enabled: true },
    { network: 'linkedin', label: 'LinkedIn', url: '', enabled: true },
  ],
  title: 'Deine Profile',
  description: 'Füge deine Social-Media-Profile hinzu, damit Besucher dir folgen können.',
  layout: 'horizontal',
  position: { desktop: 'right-center', mobile: 'bottom-center' },
  size: 'medium',
  style: 'outline',
  shape: 'rounded',
  iconColor: 'brand',
  showLabels: true,
}

export function getShareUrl(network: ShareTarget, content: ShareContent): string | null {
  const encodedUrl = encodeURIComponent(content.url)
  const encodedTitle = encodeURIComponent(content.title)
  const encodedMessage = encodeURIComponent(
    `${content.title}\n\n${content.description}\n\n${content.url}`,
  )

  switch (network) {
    case 'facebook':
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
    case 'x':
      return `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`
    case 'linkedin':
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
    case 'whatsapp':
      return `https://wa.me/?text=${encodedMessage}`
    case 'instagram':
      return null
    case 'pinterest':
      return `https://www.pinterest.com/pin/create/button/?url=${encodedUrl}&description=${encodedTitle}`
    case 'telegram':
      return `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`
    case 'email':
      return `mailto:?subject=${encodedTitle}&body=${encodedMessage}`
    case 'copy':
      return content.url
    case 'more':
      return null
    case 'threads':
      return `https://www.threads.net/intent/post?text=${encodeURIComponent(`${content.title} ${content.url}`)}`
    case 'bluesky':
      return `https://bsky.app/intent/compose?text=${encodeURIComponent(`${content.title} ${content.url}`)}`
    case 'reddit':
      return `https://www.reddit.com/submit?url=${encodedUrl}&title=${encodedTitle}`
    case 'tumblr':
      return `https://www.tumblr.com/widgets/share/tool?canonicalUrl=${encodedUrl}&title=${encodedTitle}`
    case 'flipboard':
      return `https://share.flipboard.com/bookmarklet/popout?v=2&url=${encodedUrl}&title=${encodedTitle}`
    case 'xing':
      return `https://www.xing.com/spi/shares/new?url=${encodedUrl}`
    case 'vk':
      return `https://vk.com/share.php?url=${encodedUrl}&title=${encodedTitle}`
    case 'line':
      return `https://social-plugins.line.me/lineit/share?url=${encodedUrl}`
    case 'hackernews':
      return `https://news.ycombinator.com/submitlink?u=${encodedUrl}&t=${encodedTitle}`
    case 'sms':
      return `sms:?&body=${encodeURIComponent(`${content.title} ${content.url}`)}`
  }
}

export type InstagramShareResult = 'shared' | 'copied' | 'cancelled' | 'unavailable'

export async function shareViaInstagram(
  content: ShareContent,
  options: { openDirectFallback?: boolean } = {},
): Promise<InstagramShareResult> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'unavailable'

  if (typeof navigator.share === 'function') {
    try {
      const shareText = [content.title, content.description, content.url]
        .filter(Boolean)
        .join('\n\n')
      await navigator.share({
        title: content.title,
        text: shareText,
        url: content.url,
      })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    }
  }

  let clipboardWrite: Promise<boolean> = Promise.resolve(false)
  try {
    if (navigator.clipboard?.writeText) {
      clipboardWrite = navigator.clipboard.writeText(content.url).then(
        () => true,
        () => false,
      )
    }
  } catch {
    clipboardWrite = Promise.resolve(false)
  }

  if (options.openDirectFallback !== false) {
    window.open('https://www.instagram.com/direct/inbox/', '_blank', 'noopener,noreferrer')
  }
  return (await clipboardWrite) ? 'copied' : 'unavailable'
}

export function safeExternalUrl(value: string) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
      ? parsed.toString()
      : null
  } catch {
    return null
  }
}

export function normalizeProfileUrl(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return null

  const direct = safeExternalUrl(trimmed)
  if (direct) return direct

  const looksLikeDomain = /^[^\s/:?#@]+\.[^\s/:?#@]{2,}([/?#]\S*)?$/.test(trimmed)
  return looksLikeDomain ? safeExternalUrl(`https://${trimmed}`) : null
}

export function getCurrentPageContext(): ShareContent | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null

  const url = safeExternalUrl(window.location.href)
  if (!url) return null

  const pageUrl = new URL(url)
  const title =
    document.querySelector<HTMLMetaElement>('meta[property="og:title"]')?.content?.trim() ||
    document.title.trim() ||
    pageUrl.hostname
  const description =
    document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content?.trim() ||
    document.querySelector<HTMLMetaElement>('meta[property="og:description"]')?.content?.trim() ||
    ''

  return {
    title: title.slice(0, 120),
    description: description.slice(0, 500),
    url,
  }
}

export function getWidgetFrameHeight(appearance: WidgetAppearance, itemCount: number) {
  const count = Math.max(1, itemCount)
  const buttonHeight = appearance.size === 'small' ? 32 : appearance.size === 'large' ? 48 : 40
  const gap = 8

  if (appearance.layout === 'vertical') {
    return count * buttonHeight + (count - 1) * gap + 16
  }

  const columns = appearance.showLabels ? 3 : 5
  const rows = Math.ceil(count / columns)
  return rows * buttonHeight + (rows - 1) * gap + 16
}

function escapeAttribute(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('\n', '&#10;')
    .replaceAll('\r', '&#13;')
}

function isDesktopSidePosition(position: DesktopDockPosition) {
  return position === 'left-center' || position === 'right-center'
}

function getShareButtonHeight(size: WidgetSize) {
  return size === 'small' ? 32 : size === 'large' ? 48 : 40
}

function getDockFrameWidth(position: DesktopDockPosition, size: WidgetSize) {
  if (isDesktopSidePosition(position)) return `${getShareButtonHeight(size) + 16}px`
  return 'min(560px, calc(100vw - 40px))'
}

function getShareFrameHeight(options: WidgetOptions, itemCount: number) {
  const buttonHeight = getShareButtonHeight(options.size)
  if (!isDesktopSidePosition(options.position.desktop)) return buttonHeight + 16

  const count = Math.max(1, itemCount)
  const gap = 8
  return count * buttonHeight + (count - 1) * gap + 16
}

function getDesktopDockCss(position: DesktopDockPosition) {
  switch (position) {
    case 'left-center':
      return 'left: 20px; top: 50%; transform: translateY(-50%)'
    case 'right-center':
      return 'right: 20px; top: 50%; transform: translateY(-50%)'
    case 'bottom-left':
      return 'left: 20px; bottom: 20px'
    case 'bottom-center':
      return 'left: 50%; bottom: 20px; transform: translateX(-50%)'
    case 'bottom-right':
      return 'right: 20px; bottom: 20px'
  }
}

function getConfigurationValues(
  configuration: EmbedConfiguration,
  locale: Locale = 'de',
): Array<[string, string]> {
  const withAnalyticsEndpoint = (values: Array<[string, string]>) => {
    const endpoint = configuration.analyticsEndpoint?.trim()
    if (endpoint) values.push(['analytics-endpoint', endpoint])
    return values
  }

  if (configuration.mode === 'contact') {
    return withAnalyticsEndpoint([
      ['mode', 'contact'],
      ['lang', locale],
      ['contact', serializeContactOptions(configuration.options)],
      ['desktop-position', configuration.options.position.desktop],
      ['mobile-position', configuration.options.position.mobile],
      ['height', '72'],
    ])
  }

  const itemCount =
    configuration.mode === 'share'
      ? configuration.options.networks.length
      : configuration.options.profiles.filter((profile) => profile.enabled).length
  const height =
    configuration.mode === 'share'
      ? getShareFrameHeight(configuration.options, itemCount)
      : getWidgetFrameHeight({ ...configuration.options, layout: 'vertical' }, itemCount)
  const common: Array<[string, string]> = [
    ['mode', configuration.mode],
    ['lang', locale],
    ['layout', configuration.options.layout],
    ['size', configuration.options.size],
    ['style', configuration.options.style],
    ['shape', configuration.options.shape],
    ['icon-color', configuration.options.iconColor],
    ['labels', String(configuration.options.showLabels)],
    ['height', String(height)],
  ]

  if (configuration.mode === 'share') {
    return withAnalyticsEndpoint([
      ...common,
      ['networks', configuration.options.networks.join(',')],
      ['desktop-position', configuration.options.position.desktop],
      ['mobile-position', configuration.options.position.mobile],
    ])
  }

  const profiles = configuration.options.profiles
    .filter((profile) => profile.enabled)
    .map(({ network, label, url }) => ({ network, label, url }))

  return withAnalyticsEndpoint([
    ...common,
    ['profiles', JSON.stringify(profiles)],
    ['desktop-position', configuration.options.position.desktop],
    ['mobile-position', configuration.options.position.mobile],
  ])
}

export function getEmbedAttributes(
  configuration: EmbedConfiguration,
  locale: Locale = 'de',
): Record<string, string> {
  return Object.fromEntries(getConfigurationValues(configuration, locale))
}

export function createEmbedUrl(
  origin: string,
  configuration: EmbedConfiguration,
  locale: Locale = 'de',
) {
  const normalizedOrigin = origin.replace(/\/+$/, '')
  const query = new URLSearchParams(getConfigurationValues(configuration, locale))
  return `${normalizedOrigin}/embed/?${query.toString()}`
}

function createIframeContextBridge(widgetOrigin: string) {
  return `<script>
(() => {
  const frame = document.currentScript?.previousElementSibling;
  if (!(frame instanceof HTMLIFrameElement)) return;
  const widgetOrigin = ${JSON.stringify(widgetOrigin)};
  const frameUrl = new URL(frame.src);
  const mode = frameUrl.searchParams.get('mode');
  const hasAnalyticsConsent = () => {
    if (typeof window.getaddshareAnalyticsConsent !== 'function') return false;
    try {
      return window.getaddshareAnalyticsConsent() === true;
    } catch (error) {
      return false;
    }
  };
  const analyticsEndpoint = () => {
    const configuredEndpoint = frameUrl.searchParams.get('analytics-endpoint');
    if (!configuredEndpoint) return null;
    try {
      const endpoint = new URL(configuredEndpoint, window.location.href);
      return endpoint.origin === window.location.origin || (endpoint.protocol === 'https:' && endpoint.pathname.endsWith('/analytics-endpoint.php') && !endpoint.username && !endpoint.password && !endpoint.search && !endpoint.hash) ? endpoint : null;
    } catch (error) {
      return null;
    }
  };
  const sendAnalyticsPayload = (payload) => {
    const endpoint = analyticsEndpoint();
    if (!endpoint || !hasAnalyticsConsent()) return;
    fetch(endpoint.toString(), {
      method: 'POST',
      credentials: 'omit',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => {});
  };
  const sendAnalytics = (data) => {
    const eventName = data?.eventName;
    const channel = data?.channel;
    if (!['share', 'profile_click'].includes(eventName) || typeof channel !== 'string' || channel.length > 32) return;
    sendAnalyticsPayload({ event: eventName, channel });
  };
  const sendPageView = () => {
    if (!hasAnalyticsConsent()) return;
    const endpoint = analyticsEndpoint();
    if (!endpoint) return;
    const registry = window.__getaddshareAnalyticsPageViewEndpoints instanceof Set
      ? window.__getaddshareAnalyticsPageViewEndpoints
      : (window.__getaddshareAnalyticsPageViewEndpoints = new Set());
    if (registry.has(endpoint.toString())) return;
    registry.add(endpoint.toString());
    sendAnalyticsPayload({ event: 'page_view', channel: 'site' });
  };
  sendPageView();
  window.addEventListener('getaddshare:analytics-consent', sendPageView);
  let activeSince = null;
  let visibleDuration = 0;
  let pageDurationSent = false;
  const syncPageDuration = () => {
    if (!hasAnalyticsConsent()) {
      activeSince = null;
      visibleDuration = 0;
      return;
    }
    if (document.visibilityState === 'visible') {
      if (activeSince === null) activeSince = performance.now();
    } else if (activeSince !== null) {
      visibleDuration += performance.now() - activeSince;
      activeSince = null;
    }
  };
  syncPageDuration();
  document.addEventListener('visibilitychange', syncPageDuration);
  window.addEventListener('getaddshare:analytics-consent', syncPageDuration);
  window.addEventListener('pagehide', () => {
    syncPageDuration();
    if (pageDurationSent || !hasAnalyticsConsent()) return;
    pageDurationSent = true;
    const durationMs = visibleDuration + (activeSince === null ? 0 : performance.now() - activeSince);
    const durationSeconds = Math.min(1800, Math.floor(durationMs / 1000));
    const endpoint = analyticsEndpoint();
    if (durationSeconds < 2 || !endpoint) return;
    const endpointRegistry = window.__getaddshareAnalyticsDurationEndpoints instanceof Set
      ? window.__getaddshareAnalyticsDurationEndpoints
      : (window.__getaddshareAnalyticsDurationEndpoints = new Set());
    if (endpointRegistry.has(endpoint.toString())) return;
    endpointRegistry.add(endpoint.toString());
    sendAnalyticsPayload({ event: 'page_duration', channel: 'site', duration_seconds: durationSeconds });
  }, { once: true });
  if (mode === 'contact') {
    const mobileViewport = window.matchMedia('(max-width: 639px)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    let contactOpen = false;
    const applyContact = () => {
      const isMobile = mobileViewport.matches || coarsePointer.matches;
      const requested = frameUrl.searchParams.get(isMobile ? 'mobile-position' : 'desktop-position');
      const style = frame.style;
      style.position = 'fixed';
      style.zIndex = '2147483000';
      style.border = '0';
      style.margin = '0';
      style.overflow = 'hidden';
      style.background = 'transparent';
      style.colorScheme = 'normal';
      style.transform = 'none';
      style.maxWidth = 'none';
      style.maxHeight = 'none';
      style.top = 'auto';
      style.right = 'auto';
      style.bottom = 'auto';
      style.left = 'auto';
      if (contactOpen) {
        style.top = '0';
        style.left = '0';
        style.width = '100%';
        style.height = '100%';
      } else {
        style.width = '72px';
        style.height = '72px';
        style.bottom = 'calc(12px + env(safe-area-inset-bottom, 0px))';
        style[requested === 'bottom-left' ? 'left' : 'right'] = '12px';
      }
      frame.contentWindow?.postMessage({
        type: 'addthis:viewport',
        viewport: isMobile ? 'mobile' : 'desktop',
      }, widgetOrigin);
    };
    mobileViewport.addEventListener('change', applyContact);
    coarsePointer.addEventListener('change', applyContact);
    applyContact();
    window.addEventListener('message', (event) => {
      if (event.source !== frame.contentWindow || event.origin !== widgetOrigin) return;
      if (event.data?.type === 'addthis:request-context') sendPageContext();
      if (event.data?.type === 'addthis:request-viewport') applyContact();
      if (event.data?.type === 'addthis:contact-open') {
        contactOpen = event.data.open === true;
        applyContact();
      }
    });
    frame.addEventListener('load', applyContact);
  } else if (mode === 'share' || mode === 'follow') {
    const configuredMobileItemCount = mode === 'share'
      ? (frameUrl.searchParams.get('networks') || '').split(',').filter(Boolean).length
      : (() => {
          try {
            const profiles = JSON.parse(frameUrl.searchParams.get('profiles') || '[]');
            return Array.isArray(profiles) ? profiles.length : 0;
          } catch {
            return 0;
          }
        })();
    const mobileItemCount = Math.max(1, configuredMobileItemCount);
    const mobileMargin = 8;
    const mobileFramePadding = 8;
    const mobileLogoSize = 56;
    const mobileDockGap = 8;
    const mobilePromptWidth = 240;
    const mobileBubblePadding = 6;
    const mobileGridGap = 3;
    const mobileGridButtonSize = 44;
    const mobileFrameHeight = 76;
    const mobileViewport = window.matchMedia('(max-width: 639px)');
    const coarsePointer = window.matchMedia('(pointer: coarse)');
    const isMobileViewport = () => mobileViewport.matches || coarsePointer.matches;
    const size = frameUrl.searchParams.get('size');
    const buttonHeight = size === 'small' ? 32 : size === 'large' ? 48 : 40;
    const collapsedWidth = buttonHeight + 16 + 'px';
    const expandedWidth = '224px';
    const showLabels = frameUrl.searchParams.get('labels') !== 'false';
    const requestedHeight = Number(frameUrl.searchParams.get('height'));
    const height = Number.isFinite(requestedHeight) && requestedHeight > 0
      ? Math.min(requestedHeight, 2000)
      : 96;
    let dockExpanded = false;
    let mobileDockExpanded = false;
    let moreOpen = false;

    const sendViewport = () => {
      frame.contentWindow?.postMessage({
        type: 'addthis:viewport',
        viewport: isMobileViewport() ? 'mobile' : 'desktop',
      }, widgetOrigin);
    };
    const applyDockPosition = () => {
      const isMobile = isMobileViewport();
      const requestedPosition = isMobile
        ? frameUrl.searchParams.get('mobile-position')
        : frameUrl.searchParams.get('desktop-position');
      const mobilePositions = ['bottom-left', 'bottom-center', 'bottom-right'];
      const desktopPositions = ['left-center', 'right-center', 'bottom-left', 'bottom-center', 'bottom-right'];
      const position = isMobile
        ? mobileDockExpanded
          ? (mobilePositions.includes(requestedPosition || '') ? requestedPosition : 'bottom-center')
          : 'bottom-left'
        : (desktopPositions.includes(requestedPosition || '') ? requestedPosition : 'right-center');
      const isSideDock = !isMobile && (position === 'left-center' || position === 'right-center');
      if (!isSideDock) dockExpanded = false;
      if (!isMobile) mobileDockExpanded = false;

      frame.style.position = 'fixed';
      frame.style.zIndex = '2147483000';
      frame.style.display = 'block';
      frame.style.boxSizing = 'border-box';
      frame.style.border = '0';
      frame.style.overflow = 'hidden';
      frame.style.margin = '0';
      frame.style.transition = 'width 180ms ease, height 180ms ease';
      const mobileMaxWidth = Math.max(0, window.innerWidth - mobileMargin * 2);
      const mobileCollapsedWidth = Math.min(
        mobileFramePadding * 2 + mobileLogoSize + mobileDockGap + mobilePromptWidth,
        mobileMaxWidth
      ) + 'px';
      const mobileExpandedWidth = Math.min(
        mobileFramePadding * 2 + mobileLogoSize + mobileDockGap +
          mobileItemCount * mobileGridButtonSize + (mobileItemCount - 1) * mobileGridGap +
          mobileBubblePadding * 2 + 6,
        mobileMaxWidth
      ) + 'px';
      frame.style.width = isMobile
        ? (mobileDockExpanded ? mobileExpandedWidth : mobileCollapsedWidth)
        : isSideDock
          ? (dockExpanded ? expandedWidth : collapsedWidth)
          : 'min(560px, calc(100vw - 40px))';
      frame.style.maxWidth = isMobile ? mobileMaxWidth + 'px' : 'calc(100vw - 24px)';
      frame.style.maxHeight = 'calc(100dvh - 24px)';
      frame.style.height = isSideDock
        ? height + 'px'
        : isMobile
          ? mobileFrameHeight + 'px'
          : buttonHeight + 16 + 'px';
      frame.style.top = 'auto';
      frame.style.right = 'auto';
      frame.style.bottom = 'auto';
      frame.style.left = 'auto';
      frame.style.transform = 'none';
      frame.dataset.addthisSideDock = String(isSideDock);
      frame.dataset.addthisLabels = String(showLabels);
      frame.dataset.addthisMobile = String(isMobile);
      frame.dataset.addthisCollapsedWidth = collapsedWidth;
      frame.dataset.addthisExpandedWidth = expandedWidth;

      if (position === 'left-center') {
        frame.style.left = '20px';
        frame.style.top = '50%';
        frame.style.transform = 'translateY(-50%)';
      } else if (position === 'right-center') {
        frame.style.right = '20px';
        frame.style.top = '50%';
        frame.style.transform = 'translateY(-50%)';
      } else {
        frame.style.bottom = isMobile
          ? 'calc(' + mobileMargin + 'px + env(safe-area-inset-bottom, 0px))'
          : '20px';
        if (position === 'bottom-left') {
          frame.style.left = isMobile ? mobileMargin + 'px' : '20px';
        } else if (position === 'bottom-right') {
          frame.style.right = isMobile ? mobileMargin + 'px' : '20px';
        } else {
          frame.style.left = '50%';
          frame.style.transform = 'translateX(-50%)';
        }
      }
      if (moreOpen) {
        frame.style.transition = 'none';
        frame.style.top = '0';
        frame.style.left = '0';
        frame.style.right = 'auto';
        frame.style.bottom = 'auto';
        frame.style.width = '100%';
        frame.style.height = '100%';
        frame.style.maxWidth = 'none';
        frame.style.maxHeight = 'none';
        frame.style.transform = 'none';
      }
      sendViewport();
    };

    mobileViewport.addEventListener('change', applyDockPosition);
    coarsePointer.addEventListener('change', applyDockPosition);
    window.addEventListener('resize', applyDockPosition);
    applyDockPosition();

    window.addEventListener('message', (event) => {
      if (event.source !== frame.contentWindow || event.origin !== widgetOrigin) return;
      if (event.data?.type === 'addthis:analytics-event') {
        sendAnalytics(event.data);
        return;
      }
      if (event.data?.type === 'addthis:request-context') sendPageContext();
      if (event.data?.type === 'addthis:request-viewport') sendViewport();
      if (event.data?.type === 'addthis:more-open') {
        const opening = event.data.open === true;
        let dockRect = null;
        if (opening && !moreOpen) {
          const rect = frame.getBoundingClientRect();
          dockRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
        }
        moreOpen = opening;
        applyDockPosition();
        if (dockRect) {
          frame.contentWindow?.postMessage({ type: 'addthis:more-frame', rect: dockRect }, widgetOrigin);
        }
        return;
      }
      if (event.data?.type !== 'addthis:dock-expand') return;
      if (event.data.mobile === true) {
        if (frame.dataset.addthisMobile !== 'true') return;
        mobileDockExpanded = event.data.expanded === true;
        applyDockPosition();
        return;
      }
      if (
        frame.dataset.addthisSideDock === 'true' &&
        frame.dataset.addthisLabels === 'true'
      ) {
        dockExpanded = event.data.expanded === true;
        frame.style.width = dockExpanded
          ? frame.dataset.addthisExpandedWidth || expandedWidth
          : frame.dataset.addthisCollapsedWidth || collapsedWidth;
      }
    });
  } else {
    window.addEventListener('message', (event) => {
      if (event.source === frame.contentWindow && event.origin === widgetOrigin && event.data?.type === 'addthis:request-context') {
        sendPageContext();
      }
    });
  }

  const sendPageContext = () => {
    frame.contentWindow?.postMessage({
      type: 'addthis:page-context',
      title: document.querySelector('meta[property="og:title"]')?.getAttribute('content') || document.title,
      description: document.querySelector('meta[name="description"]')?.getAttribute('content')
        || document.querySelector('meta[property="og:description"]')?.getAttribute('content')
        || '',
      url: window.location.href,
    }, widgetOrigin);
  };
  frame.addEventListener('load', () => {
    sendPageContext();
    frame.contentWindow?.postMessage({
      type: 'addthis:viewport',
      viewport:
        window.matchMedia('(max-width: 639px)').matches ||
        window.matchMedia('(pointer: coarse)').matches
          ? 'mobile'
          : 'desktop',
    }, widgetOrigin);
  });
  window.addEventListener('popstate', sendPageContext);
  window.addEventListener('hashchange', sendPageContext);
  sendPageContext();
})();
</script>`
}

export function createEmbedSnippet(
  format: EmbedFormat,
  origin: string,
  configuration: EmbedConfiguration,
  locale: Locale = 'de',
) {
  const normalizedOrigin = origin.replace(/\/+$/, '')
  const values = getConfigurationValues(configuration, locale)
  const embedUrl = createEmbedUrl(normalizedOrigin, configuration, locale)
  const title = translate(
    locale,
    configuration.mode === 'share'
      ? 'Social-Media-Share-Leiste'
      : configuration.mode === 'follow'
        ? 'Social-Media-Profil-Links'
        : 'Kontaktformular',
  )
  const copyrightText = translate(locale, '© {year} getaddshare. Alle Rechte vorbehalten.', {
    year: new Date().getFullYear(),
  })
  const removalNotice = translate(locale, 'Dieser Hinweis ist verpflichtend und darf nicht entfernt werden.')
  const copyrightComment = `<!-- ${copyrightText} ${removalNotice} -->`
  const consentScript = configuration.analyticsEndpoint?.trim()
    ? `<script src="${escapeAttribute(`${normalizedOrigin}/addshare-consent.js`)}" data-analytics-enabled="true" data-lang="${escapeAttribute(locale)}"></script>\n`
    : ''
  const height = values.find(([name]) => name === 'height')?.[1] ?? '96'
  const iframeStyle =
    configuration.mode === 'contact'
      ? [
          'border: 0',
          'overflow: hidden',
          'position: fixed',
          'z-index: 2147483000',
          'width: 72px',
          'height: 72px',
          'background: transparent',
          'color-scheme: normal',
          'bottom: 12px',
          `${configuration.options.position.desktop === 'bottom-left' ? 'left' : 'right'}: 12px`,
        ].join('; ')
      : [
          'border: 0',
          'overflow: hidden',
          'position: fixed',
          'z-index: 2147483000',
          `width: ${getDockFrameWidth(configuration.options.position.desktop, configuration.options.size)}`,
          'max-width: calc(100vw - 24px)',
          'max-height: calc(100dvh - 24px)',
          getDesktopDockCss(configuration.options.position.desktop),
        ].join('; ')
  const iframe = `<iframe\n  src="${escapeAttribute(embedUrl)}"\n  title="${title}"\n  width="100%"\n  height="${height}"\n  loading="eager"\n  referrerpolicy="strict-origin-when-cross-origin"\n  allow="clipboard-write; web-share"\n  style="${escapeAttribute(iframeStyle)}"\n></iframe>`

  if (format === 'iframe') {
    return `${consentScript}${iframe}\n${createIframeContextBridge(normalizedOrigin)}\n${copyrightComment}`
  }

  if (format === 'webcomponent') {
    const elementAttributes = values
      .map(([name, value]) => `  ${name}="${escapeAttribute(value)}"`)
      .join('\n')

    return `${consentScript}<addshare-widget\n${elementAttributes}\n></addshare-widget>\n<script async src="${normalizedOrigin}/addshare-widget.js"></script>\n${copyrightComment}`
  }

  const dataAttributes = values
    .map(([name, value]) => `  data-${name}="${escapeAttribute(value)}"`)
    .join('\n')

  return `${consentScript}<div data-addshare-widget\n${dataAttributes}\n></div>\n<script async src="${normalizedOrigin}/addshare.js"></script>\n${copyrightComment}`
}
