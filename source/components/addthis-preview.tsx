'use client'

import { useEffect, useState } from 'react'
import { Monitor, Smartphone } from 'lucide-react'

import { AddthisEmbedWidget } from '@/components/addthis-embed-widget'
import { ContactWidget } from '@/components/contact-widget'
import type { ContactOptions } from '@/components/contact-form-model'
import {
  DEFAULT_PROFILE_WIDGET_OPTIONS,
  normalizeProfileUrl,
  type ProfileNetworkId,
  type ProfileWidgetOptions,
  type ShareContent,
  type ShareTarget,
  type WidgetMode,
  type WidgetOptions,
} from '@/components/addthis-model'
import {
  getWidgetButtonClassNames,
  getWidgetButtonStyle,
  getWidgetIconClassName,
  getWidgetIconVariant,
} from '@/components/addthis-widget-styles'
import { SocialNetworkIcon } from '@/components/social-network-icon'
import { useLanguage } from '@/components/language-provider'
import { cn } from '@/lib/utils'

type AddthisPreviewProps = {
  mode: WidgetMode
  options: WidgetOptions
  content: ShareContent | null
  profileOptions: ProfileWidgetOptions
  contactOptions: ContactOptions
  onShare: (network: ShareTarget) => void
}

export function AddthisPreview({
  mode,
  options,
  content,
  profileOptions,
  contactOptions,
  onShare,
}: AddthisPreviewProps) {
  const { locale, t } = useLanguage()
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop')
  const activeProfiles = profileOptions.profiles.filter((profile) => profile.enabled)
  const hostUrlLabel = t('Deine Webseite')

  useEffect(() => {
    const mobileViewport = window.matchMedia('(max-width: 639px)')
    const updateViewport = () => setViewport(mobileViewport.matches ? 'mobile' : 'desktop')
    updateViewport()
    mobileViewport.addEventListener('change', updateViewport)
    return () => mobileViewport.removeEventListener('change', updateViewport)
  }, [])

  if (mode === 'contact') {
    return (
      <section aria-labelledby="preview-heading" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-primary">{t('LIVE-VORSCHAU')}</p>
            <h2 id="preview-heading" className="mt-1 text-lg font-semibold tracking-tight">
              {t('Kontaktformular auf deiner Seite')}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {t('Klicke auf den Button, um das Formular auszuprobieren. In der Vorschau wird nichts versendet.')}
            </p>
          </div>
          <div
            aria-label={t('Vorschaugröße')}
            className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-card p-1"
            role="group"
          >
            <button
              aria-label={t('Desktop-Vorschau')}
              aria-pressed={viewport === 'desktop'}
              className={cn(
                'flex size-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                viewport === 'desktop'
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
              onClick={() => setViewport('desktop')}
              type="button"
            >
              <Monitor aria-hidden="true" className="size-4" />
            </button>
            <button
              aria-label={t('Mobile-Vorschau')}
              aria-pressed={viewport === 'mobile'}
              className={cn(
                'flex size-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                viewport === 'mobile'
                  ? 'bg-secondary text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
              onClick={() => setViewport('mobile')}
              type="button"
            >
              <Smartphone aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
          <div
            className={cn(
              'mx-auto overflow-hidden rounded-xl border border-border bg-card transition-[max-width] duration-300',
              viewport === 'mobile' ? 'max-w-sm' : 'w-full',
            )}
          >
            <div className="flex h-10 items-center gap-3 border-b border-border bg-muted px-3">
              <div aria-hidden="true" className="flex shrink-0 items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-foreground/20" />
                <span className="size-2.5 rounded-full bg-foreground/20" />
                <span className="size-2.5 rounded-full bg-foreground/20" />
              </div>
              <div className="min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-1 text-sm text-muted-foreground">
                <span className="block truncate">{hostUrlLabel}</span>
              </div>
            </div>
            <div className="relative h-[34rem] overflow-hidden bg-background">
              <ContactWidget locale={locale} options={contactOptions} preview={{ viewport }} />
            </div>
          </div>
        </div>
      </section>
    )
  }

  const desktopPosition =
    mode === 'share' ? options.position.desktop : profileOptions.position.desktop
  const mobilePosition =
    mode === 'share' ? options.position.mobile : profileOptions.position.mobile
  const isDesktopSideDock =
    viewport === 'desktop' &&
    (desktopPosition === 'left-center' || desktopPosition === 'right-center')
  const dockOnLeft = isDesktopSideDock && desktopPosition === 'left-center'
  const bottomPosition = viewport === 'mobile' ? mobilePosition : desktopPosition
  const bottomDockAlignment =
    bottomPosition === 'bottom-left' ? 'left' : bottomPosition === 'bottom-right' ? 'right' : 'center'

  return (
    <section aria-labelledby="preview-heading" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-primary">{t('LIVE-VORSCHAU')}</p>
          <h2 id="preview-heading" className="mt-1 text-lg font-semibold tracking-tight">
            {t(mode === 'share' ? 'Share-Dock am Browserrand' : 'Profile auf deiner Seite verlinken')}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {mode === 'share'
              ? t('Die Vorschau zeigt nur das Widget auf einer leeren Fläche. Geteilt werden weiterhin Host-URL und Seitenmetadaten.')
              : t('Desktop vertikal am Browserrand, mobil horizontal unten. Beide Positionen sind separat anpassbar.')}
          </p>
        </div>
        <div
          aria-label={t('Vorschaugröße')}
          className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-card p-1"
          role="group"
        >
          <button
            aria-label={t('Desktop-Vorschau')}
            aria-pressed={viewport === 'desktop'}
            className={cn(
              'flex size-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              viewport === 'desktop'
                ? 'bg-secondary text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
            onClick={() => setViewport('desktop')}
            type="button"
          >
            <Monitor aria-hidden="true" className="size-4" />
          </button>
          <button
            aria-label={t('Mobile-Vorschau')}
            aria-pressed={viewport === 'mobile'}
            className={cn(
              'flex size-9 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              viewport === 'mobile'
                ? 'bg-secondary text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
            onClick={() => setViewport('mobile')}
            type="button"
          >
            <Smartphone aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
        <div
          className={cn(
            'mx-auto overflow-hidden rounded-xl border border-border bg-card transition-[max-width] duration-300',
            viewport === 'mobile' ? 'max-w-sm' : 'w-full',
          )}
        >
          <div className="flex h-10 items-center gap-3 border-b border-border bg-muted px-3">
            <div aria-hidden="true" className="flex shrink-0 items-center gap-1.5">
              <span className="size-2.5 rounded-full bg-foreground/20" />
              <span className="size-2.5 rounded-full bg-foreground/20" />
              <span className="size-2.5 rounded-full bg-foreground/20" />
            </div>
            <div className="min-w-0 flex-1 rounded-lg border border-border bg-card px-3 py-1 text-sm text-muted-foreground">
              <span className="block truncate">{hostUrlLabel}</span>
            </div>
          </div>

          <div
            className={cn(
              'flex h-[30rem] overflow-hidden bg-card',
              isDesktopSideDock ? 'flex-row' : 'flex-col',
            )}
          >
            {isDesktopSideDock && dockOnLeft &&
              (mode === 'share' ? (
                <LiveShareWidgetPreview
                  alignment={bottomDockAlignment}
                  content={content}
                  onShare={onShare}
                  options={options}
                  placement="left"
                  viewport={viewport}
                />
              ) : (
                <ProfileWidgetPreview
                  alignment={bottomDockAlignment}
                  options={profileOptions}
                  placement="left"
                  profiles={activeProfiles}
                  viewport={viewport}
                />
              ))}

            <div
              aria-hidden="true"
              className={cn(
                'min-h-0 flex-1 bg-background',
                isDesktopSideDock ? 'min-w-0' : 'w-full',
              )}
            />

            {(!isDesktopSideDock || !dockOnLeft) &&
              (mode === 'share' ? (
                <LiveShareWidgetPreview
                  alignment={bottomDockAlignment}
                  content={content}
                  onShare={onShare}
                  options={options}
                  placement={isDesktopSideDock ? 'right' : 'bottom'}
                  viewport={viewport}
                />
              ) : (
                <ProfileWidgetPreview
                  alignment={bottomDockAlignment}
                  options={profileOptions}
                  placement={isDesktopSideDock ? 'right' : 'bottom'}
                  profiles={activeProfiles}
                  viewport={viewport}
                />
              ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function LiveShareWidgetPreview({
  options,
  content,
  onShare,
  viewport,
  placement,
  alignment = 'center',
}: {
  options: WidgetOptions
  content: ShareContent | null
  onShare: (network: ShareTarget) => void
  viewport: 'desktop' | 'mobile'
  placement: 'left' | 'right' | 'bottom'
  alignment?: 'left' | 'center' | 'right'
}) {
  const { locale, t } = useLanguage()
  const alignmentClass =
    alignment === 'left'
      ? 'justify-start'
      : alignment === 'right'
        ? 'justify-end'
        : 'justify-center'

  return (
    <aside
      aria-label={t('Fixiertes Social-Media-Share-Dock')}
      className={cn(
        'flex min-w-0 shrink-0 bg-muted/20',
        placement === 'left' && 'w-48 items-center justify-start border-r border-border',
        placement === 'right' && 'w-48 items-center justify-end border-l border-border',
        placement === 'bottom' && cn('w-full items-center border-t border-border', alignmentClass),
      )}
    >
      {options.networks.length > 0 ? (
        <AddthisEmbedWidget
          configuration={{ mode: 'share', options }}
          initialContext={content}
          locale={locale}
          preview={{ viewport, onShare }}
        />
      ) : (
        <p className="m-2 rounded-lg border border-border bg-card px-3 py-2 text-sm leading-relaxed text-muted-foreground">
          {t('Aktiviere im Editor einen Kanal, um das Share-Dock hier zu sehen.')}
        </p>
      )}
    </aside>
  )
}

function ProfileWidgetPreview({
  options,
  profiles,
  placement,
  viewport,
  alignment = 'center',
}: {
  options: ProfileWidgetOptions
  profiles: ProfileWidgetOptions['profiles']
  placement: 'left' | 'right' | 'bottom'
  viewport: 'desktop' | 'mobile'
  alignment?: 'left' | 'center' | 'right'
}) {
  const { locale, t } = useLanguage()
  const [hoveredProfile, setHoveredProfile] = useState<ProfileNetworkId | null>(null)
  const visibleProfiles = profiles.length > 0 ? profiles : DEFAULT_PROFILE_WIDGET_OPTIONS.profiles
  const isSideDock = placement !== 'bottom'
  const alignmentClass =
    alignment === 'left'
      ? 'justify-start'
      : alignment === 'right'
        ? 'justify-end'
        : 'justify-center'

  return (
    <aside
      aria-label={t('Fixiertes Social-Media-Profil-Dock')}
      className={cn(
        'flex shrink-0 bg-muted/20',
        placement === 'left' && 'w-48 items-center justify-start border-r border-border',
        placement === 'right' && 'w-48 items-center justify-end border-l border-border',
        placement === 'bottom' && cn('min-w-0 w-full items-center border-t border-border', alignmentClass),
      )}
      onMouseLeave={() => setHoveredProfile(null)}
    >
      {viewport === 'mobile' ? (
        <AddthisEmbedWidget
          configuration={{ mode: 'follow', options }}
          locale={locale}
          preview={{ viewport }}
        />
      ) : (
        <div
          aria-label={t('Links zu unseren Social-Media-Profilen')}
          className={cn(
            'flex gap-2 p-2',
            isSideDock
              ? cn('flex-col', placement === 'right' ? 'items-end' : 'items-start')
              : 'inline-flex min-w-0 max-w-full flex-nowrap items-center overflow-x-auto overscroll-x-contain',
          )}
          role="group"
        >
          {visibleProfiles.map((profile) => {
            const href = normalizeProfileUrl(profile.url)
            const showLabel = options.showLabels && isSideDock && hoveredProfile === profile.network
            const className = cn(
              getWidgetButtonClassNames(options, showLabel),
              showLabel && placement === 'right' && 'flex-row-reverse',
              !isSideDock && 'shrink-0',
            )
            const icon = (
              <>
                <SocialNetworkIcon
                  className={getWidgetIconClassName(options)}
                  network={profile.network}
                  variant={getWidgetIconVariant(options)}
                />
                {showLabel && <span className="whitespace-nowrap">{profile.label}</span>}
              </>
            )

            return href ? (
              <a
                key={profile.network}
                aria-label={t('Profil {label} öffnen', { label: profile.label })}
                className={className}
                href={href}
                onBlur={() => setHoveredProfile(null)}
                onFocus={() => setHoveredProfile(profile.network)}
                onMouseEnter={() => setHoveredProfile(profile.network)}
                rel="noreferrer noopener"
                style={getWidgetButtonStyle(options, profile.network)}
                target="_blank"
                title={profile.label}
              >
                {icon}
              </a>
            ) : (
              <button
                key={profile.network}
                aria-label={t('{label}: gültige Profil-URL fehlt', { label: profile.label })}
                className={cn(className, 'cursor-not-allowed opacity-50')}
                disabled
                onBlur={() => setHoveredProfile(null)}
                onFocus={() => setHoveredProfile(profile.network)}
                onMouseEnter={() => setHoveredProfile(profile.network)}
                style={getWidgetButtonStyle(options, profile.network)}
                type="button"
              >
                {icon}
              </button>
            )
          })}
        </div>
      )}
    </aside>
  )
}
