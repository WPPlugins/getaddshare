'use client'

import { useState } from 'react'
import {
  Check,
  Info,
  Link2,
  Palette,
  Share2,
  X,
  type LucideIcon,
} from 'lucide-react'

import {
  FOLLOW_NETWORKS,
  SHARE_NETWORKS,
  type DesktopDockPosition,
  type ProfileNetworkId,
  type ProfileWidgetOptions,
  type WidgetAppearance,
  type WidgetMode,
  type WidgetOptions,
  type WidgetShape,
  type WidgetSize,
  type WidgetStyle,
} from '@/components/addthis-model'
import {
  getWidgetButtonStyle,
  getWidgetIconVariant,
} from '@/components/addthis-widget-styles'
import { SelectMenu } from '@/components/select-menu'
import { SocialNetworkIcon } from '@/components/social-network-icon'
import { useLanguage } from '@/components/language-provider'
import { cn } from '@/lib/utils'

type SettingsTab = 'targets' | 'design'

type AddthisSettingsProps = {
  mode: WidgetMode
  options: WidgetOptions
  profileOptions: ProfileWidgetOptions
  onOptionsChange: (options: WidgetOptions) => void
  onProfileOptionsChange: (options: ProfileWidgetOptions) => void
}

export function AddthisSettings({
  mode,
  options,
  profileOptions,
  onOptionsChange,
  onProfileOptionsChange,
}: AddthisSettingsProps) {
  const { t } = useLanguage()
  const [activeTab, setActiveTab] = useState<SettingsTab>('targets')
  const [profileToAdd, setProfileToAdd] = useState('')
  const appearance = mode === 'share' ? options : profileOptions
  const tabs: Array<{ id: SettingsTab; label: string; icon: LucideIcon }> = [
    { id: 'targets', label: mode === 'share' ? t('Kanäle') : t('Profile'), icon: mode === 'share' ? Share2 : Link2 },
    { id: 'design', label: t('Design'), icon: Palette },
  ]

  function updateAppearance(key: keyof WidgetAppearance, value: WidgetAppearance[keyof WidgetAppearance]) {
    const nextAppearance = { ...appearance, [key]: value } as WidgetAppearance

    if (mode === 'share') {
      onOptionsChange({ ...options, ...nextAppearance })
    } else {
      onProfileOptionsChange({ ...profileOptions, ...nextAppearance })
    }
  }

  function toggleNetwork(network: (typeof SHARE_NETWORKS)[number]['id']) {
    const networks = options.networks.includes(network)
      ? options.networks.filter((activeNetwork) => activeNetwork !== network)
      : [...options.networks, network]

    onOptionsChange({ ...options, networks })
  }

  function addProfile(networkId: string) {
    const network = FOLLOW_NETWORKS.find((item) => item.id === networkId)
    if (!network || profileOptions.profiles.some((profile) => profile.network === network.id)) return

    onProfileOptionsChange({
      ...profileOptions,
      profiles: [
        ...profileOptions.profiles,
        {
          network: network.id,
          label: network.label,
          url: network.defaultUrl,
          enabled: true,
        },
      ],
    })
    setProfileToAdd('')
  }

  function updateProfile(network: ProfileNetworkId, key: 'label' | 'url', value: string) {
    onProfileOptionsChange({
      ...profileOptions,
      profiles: profileOptions.profiles.map((profile) =>
        profile.network === network ? { ...profile, [key]: value } : profile,
      ),
    })
  }

  function removeProfile(network: ProfileNetworkId) {
    onProfileOptionsChange({
      ...profileOptions,
      profiles: profileOptions.profiles.filter((profile) => profile.network !== network),
    })
  }

  return (
    <section
      aria-labelledby="settings-heading"
      className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-primary">
            {t(mode === 'share' ? 'TEILEN' : 'PROFIL-VERLINKUNGEN')}
          </p>
          <h2 id="settings-heading" className="mt-1 text-lg font-semibold tracking-tight">
            {t(mode === 'share' ? 'Share-Widget' : 'Profil-Widget')}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {mode === 'share'
              ? t('Desktop rechts als Icon-Leiste mit Namen beim Hover; mobil horizontal unten fixiert.')
              : t('Desktop vertikal am Browserrand, mobil horizontal unten. Beide Positionen sind separat anpassbar.')}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
          {t('Live')}
        </span>
      </div>

      <div
        aria-label={t('Widget-Einstellungen')}
        className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
        role="group"
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-pressed={activeTab === id}
            className={cn(
              'flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              activeTab === id
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
            onClick={() => setActiveTab(id)}
            type="button"
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="mt-5" key={`${mode}-${activeTab}`}>
        {activeTab === 'targets' && mode === 'share' && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{t('Netzwerke zum Teilen')}</h3>
              <span className="text-sm text-muted-foreground">{t('{count} aktiv', { count: options.networks.length })}</span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {t('Wenn das System-Teilen-Menü verfügbar ist, wird die Host-URL als Text und Link übergeben. Sonst wird sie kopiert; in der Vorschau kannst du anschließend Instagram Direct öffnen, einen Chat wählen und sie einfügen.')}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2">
              {SHARE_NETWORKS.map((network) => {
                const isSelected = options.networks.includes(network.id)

                return (
                  <button
                    key={network.id}
                    aria-pressed={isSelected}
                    className={cn(
                      'flex min-h-16 min-w-0 flex-col items-stretch justify-between gap-2 rounded-xl border px-2.5 py-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      isSelected
                        ? 'border-primary/40 bg-primary/5 text-foreground'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                    onClick={() => toggleNetwork(network.id)}
                    type="button"
                  >
                    <span className="flex w-full items-center justify-between">
                      <SocialNetworkIcon
                        className="size-5 shrink-0"
                        network={network.id}
                        variant="brand"
                      />
                      {isSelected && <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />}
                    </span>
                    <span className="block w-full truncate text-sm font-medium">
                      {network.id === 'copy' ? t('Link kopieren') : t(network.label)}
                    </span>
                  </button>
                )
              })}
            </div>

            {options.networks.length === 0 && (
              <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-sm leading-relaxed text-muted-foreground">
                {t('Aktiviere mindestens einen Kanal für deine Vorschau.')}
              </p>
            )}
          </div>
        )}

        {activeTab === 'targets' && mode === 'follow' && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{t('Eigene Profile')}</h3>
              <span className="text-sm text-muted-foreground">
                {profileOptions.profiles.length} {t('Profile')}
              </span>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {t('Hier führen Klicks zu deinen Kanälen — nicht zum Teilen des Beitrags.')}
            </p>

            <div className="mt-4 flex flex-col gap-3">
              {profileOptions.profiles.map((profile) => (
                <div
                  key={profile.network}
                  className="rounded-xl border border-border bg-card p-3"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <SocialNetworkIcon
                      className="size-5 shrink-0"
                      network={profile.network}
                      variant="brand"
                    />
                    <label
                      className="min-w-0 flex-1 truncate text-sm font-semibold"
                      htmlFor={`profile-label-${profile.network}`}
                    >
                      {profile.label}
                    </label>
                    <button
                      aria-label={t('{label} entfernen', { label: profile.label })}
                      className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => removeProfile(profile.network)}
                      type="button"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                    <input
                    autoComplete="off"
                    aria-label={t('{label} Profil-URL', { label: profile.label })}

                    className="min-h-10 w-full rounded-lg border border-border bg-background px-2.5 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    id={`profile-label-${profile.network}`}
                    onChange={(event) => updateProfile(profile.network, 'url', event.target.value)}
                    placeholder={t('deinprofil')}
                    spellCheck={false}
                    type="url"
                    value={profile.url}
                  />
                </div>
              ))}
            </div>

            <div className="mt-4">
              <label className="mb-1.5 block text-sm font-semibold" htmlFor="add-profile">
                {t('Plattform hinzufügen')}
              </label>
              <SelectMenu
                id="add-profile"
                menuClassName="max-h-64"
                onChange={addProfile}
                options={[
                  { value: '', label: t('Plattform auswählen') },
                  ...FOLLOW_NETWORKS.filter(
                    (network) =>
                      !profileOptions.profiles.some((profile) => profile.network === network.id),
                  ).map((network) => ({ value: network.id, label: network.label })),
                ]}
                triggerClassName="min-h-11 rounded-xl border border-border bg-card px-3 text-sm text-foreground"
                value={profileToAdd}
              />
            </div>
          </div>
        )}

        {activeTab === 'design' && (
          <div className="flex flex-col gap-5">
            <DockPositionEditor
              position={mode === 'share' ? options.position : profileOptions.position}
              onDesktopChange={(desktop) => {
                if (mode === 'share') {
                  onOptionsChange({
                    ...options,
                    position: { ...options.position, desktop },
                  })
                  return
                }
                onProfileOptionsChange({
                  ...profileOptions,
                  position: { ...profileOptions.position, desktop },
                })
              }}
            />
            <AppearanceEditor appearance={appearance} mode={mode} onChange={updateAppearance} />
          </div>
        )}

      </div>
    </section>
  )
}

function DockPositionEditor({
  position,
  onDesktopChange,
}: {
  position: WidgetOptions['position']
  onDesktopChange: (position: DesktopDockPosition) => void
}) {
  const { t } = useLanguage()
  const desktopPositions: Array<{ value: DesktopDockPosition; label: string }> = [
    { value: 'left-center', label: 'Linker Rand · Mitte' },
    { value: 'right-center', label: 'Rechter Rand · Mitte' },
    { value: 'bottom-left', label: 'Unterer Rand · links' },
    { value: 'bottom-center', label: 'Unterer Rand · mittig' },
    { value: 'bottom-right', label: 'Unterer Rand · rechts' },
  ]
  return (
    <div className="rounded-xl border border-border bg-muted/40 p-3">
      <h3 className="text-sm font-semibold">{t('Position am Browserrand')}</h3>
      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
        {t('Seitlich steht das Dock vertikal, am unteren Rand und mobil horizontal. Die Vorschau übernimmt jede Auswahl direkt.')}
      </p>
      <div className="mt-3 flex flex-col gap-3">
        <div>
          <label className="mb-1.5 block text-sm font-medium" htmlFor="dock-desktop-position">
            {t('Desktop')}
          </label>
          <SelectMenu
            id="dock-desktop-position"
            onChange={(next) => onDesktopChange(next as DesktopDockPosition)}
            options={desktopPositions.map((choice) => ({
              value: choice.value,
              label: t(choice.label),
            }))}
            triggerClassName="min-h-11 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
            value={position.desktop}
          />
        </div>
        <div>
          <p className="mb-1.5 text-sm font-medium">{t('Mobil')}</p>
          <div className="flex min-h-11 items-center rounded-lg border border-border bg-background px-3 text-sm text-foreground">
            {t('Unten mittig')}
          </div>
          <div
            className="mt-2 flex items-start gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-sm leading-relaxed text-muted-foreground"
            role="note"
          >
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              {t('Mobil ist das Widget aktuell fest am unteren Rand angeordnet. Weitere Positionen können später ergänzt werden.')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

function AppearanceEditor({
  appearance,
  mode,
  onChange,
}: {
  appearance: WidgetAppearance
  mode: WidgetMode
  onChange: (key: keyof WidgetAppearance, value: WidgetAppearance[keyof WidgetAppearance]) => void
}) {
  const { t } = useLanguage()
  const styles: Array<{ value: WidgetStyle; label: string; description: string }> = [
    { value: 'brand', label: 'Markenfarben', description: 'Jede Plattform' },
    { value: 'filled', label: 'Addthis', description: 'Addthis-Teal' },
    { value: 'outline', label: 'Kontur', description: 'Feiner Rand' },
    { value: 'minimal', label: 'Minimal', description: 'Ohne Fläche' },
  ]
  const shapes: Array<{ value: WidgetShape; label: string }> = [
    { value: 'rounded', label: 'Rundungen' },
    { value: 'circle', label: 'Kreis' },
    { value: 'square', label: 'Eckig' },
  ]
  const sizes: Array<{ value: WidgetSize; label: string }> = [
    { value: 'small', label: 'Klein' },
    { value: 'medium', label: 'Mittel' },
    { value: 'large', label: 'Groß' },
  ]

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h3 className="text-sm font-semibold">{t('Button-Stil')}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {t('Wähle Markenfarben, Addthis-Füllung, Kontur oder reine Icons.')}
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {styles.map((choice) => {
            const sampleAppearance = { ...appearance, style: choice.value }
            const iconVariant = getWidgetIconVariant(sampleAppearance)

            return (
              <button
                key={choice.value}
                aria-pressed={appearance.style === choice.value}
                className={cn(
                  'flex flex-col items-start gap-2 rounded-xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  appearance.style === choice.value
                    ? 'border-primary/50 bg-primary/5'
                    : 'border-border bg-card hover:bg-muted',
                )}
                onClick={() => onChange('style', choice.value)}
                type="button"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-9 shrink-0 items-center justify-center rounded-lg',
                    choice.value === 'brand' || choice.value === 'filled'
                      ? 'text-card'
                      : 'border border-border bg-card',
                    choice.value === 'filled' && 'bg-primary',
                  )}
                  style={getWidgetButtonStyle(sampleAppearance, 'facebook')}
                >
                  <SocialNetworkIcon
                    className="size-4"
                    network="facebook"
                    variant={iconVariant}
                  />
                </span>
                <span className="min-w-0 max-w-full">
                  <span className="block text-sm font-semibold leading-snug text-balance break-words hyphens-auto">
                    {t(choice.label).replace('Markenfarben', 'Marken\u00ADfarben')}
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-muted-foreground text-pretty break-words hyphens-auto">
                    {t(choice.description)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">{t('Form der Icons')}</h3>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label={t('Form der Icons')}>
          {shapes.map((shape) => (
            <button
              key={shape.value}
              aria-pressed={appearance.shape === shape.value}
              className={cn(
                'flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border px-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                appearance.shape === shape.value
                  ? 'border-primary/40 bg-primary/5 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
              onClick={() => onChange('shape', shape.value)}
              type="button"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-7 items-center justify-center border border-current',
                  shape.value === 'circle'
                    ? 'rounded-full'
                    : shape.value === 'square'
                      ? 'rounded-sm'
                      : 'rounded-lg',
                )}
              >
                <SocialNetworkIcon className="size-4" network="instagram" variant="brand" />
              </span>
              {t(shape.label)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">{t('Größe')}</h3>
        <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label={t('Button-Größe')}>
          {sizes.map((size) => (
            <button
              key={size.value}
              aria-pressed={appearance.size === size.value}
              className={cn(
                'min-h-10 rounded-xl border px-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                appearance.size === size.value
                  ? 'border-primary/40 bg-primary/5 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
              onClick={() => onChange('size', size.value)}
              type="button"
            >
              {t(size.label)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold">{t('Iconfarbe')}</h3>
        <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label={t('Iconfarbe')}>
          {[
            { value: 'brand', label: 'Markenfarbe', iconVariant: 'brand' },
            { value: 'mono', label: 'Einfarbig', iconVariant: 'mono' },
          ].map((color) => (
            <button
              key={color.value}
              aria-pressed={appearance.iconColor === color.value}
              className={cn(
                'flex min-h-10 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                appearance.iconColor === color.value
                  ? 'border-primary/40 bg-primary/5 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
              onClick={() => onChange('iconColor', color.value as WidgetAppearance['iconColor'])}
              type="button"
            >
              <SocialNetworkIcon
                className="size-4"
                network="instagram"
                variant={color.iconVariant as 'brand' | 'mono'}
              />
              {t(color.label)}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          {t('Bei Markenfarben und Addthis-Füllung bleiben die Logos kontrastreich weiß.')}
        </p>
      </div>

      <button
        aria-checked={appearance.showLabels}
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-3 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => onChange('showLabels', !appearance.showLabels)}
        role="switch"
        type="button"
      >
        <span>
          <span className="block text-sm font-medium">
            {t(mode === 'share' ? 'Namen beim Hover einblenden' : 'Labels anzeigen')}
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
            {mode === 'share'
              ? t('Auf Desktop klappt der Name links neben dem Icon auf.')
              : t('Namen neben den Icons zeigen')}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={cn(
            'flex h-6 w-11 shrink-0 items-center rounded-full p-1 transition-colors',
            appearance.showLabels ? 'bg-primary' : 'bg-muted-foreground/40',
          )}
        >
          <span
            className={cn(
              'size-4 rounded-full bg-card transition-transform',
              appearance.showLabels && 'translate-x-5',
            )}
          />
        </span>
      </button>
    </div>
  )
}
