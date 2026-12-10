'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Check, Link2, Loader2, Mail, Save, Share2 } from 'lucide-react'

import { AddthisPreview } from '@/components/addthis-preview'
import { AddthisSettings } from '@/components/addthis-settings'
import {
  DEFAULT_PROFILE_WIDGET_OPTIONS,
  DEFAULT_WIDGET_OPTIONS,
  getCurrentPageContext,
  getEmbedAttributes,
  type EmbedConfiguration,
  type ProfileWidgetOptions,
  type ShareContent,
  type WidgetMode,
  type WidgetOptions,
} from '@/components/addthis-model'
import { BrandLogo } from '@/components/brand-logo'
import { ContactSettings } from '@/components/contact-settings'
import { DEFAULT_CONTACT_OPTIONS, type ContactOptions } from '@/components/contact-form-model'
import { useLanguage } from '@/components/language-provider'
import { isLocale, type Locale } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type EnabledState = Record<WidgetMode, boolean>

type StudioState = {
  share: WidgetOptions
  follow: ProfileWidgetOptions
  contact: ContactOptions
  enabled: EnabledState
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'conflict'

type ConnectionState = 'waiting' | 'ready' | 'standalone' | 'error'

const HASH_CONFIG_PATTERN = /^#getaddshare=([A-Za-z0-9_-]+)$/

function readHashConfig(): WordPressStudioBootstrap | null {
  const match = window.location.hash.match(HASH_CONFIG_PATTERN)
  if (!match) return null

  try {
    const base64 = match[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const parsed: unknown = JSON.parse(window.atob(padded))
    if (!isRecord(parsed) || typeof parsed.ajaxUrl !== 'string' || typeof parsed.nonce !== 'string') {
      return null
    }
    if (new URL(parsed.ajaxUrl, window.location.href).origin !== window.location.origin) return null

    return {
      ajaxUrl: parsed.ajaxUrl,
      nonce: parsed.nonce,
      locale: typeof parsed.locale === 'string' ? parsed.locale : '',
      state: null,
    }
  } catch {
    return null
  }
}

type WordPressStudioBootstrap = {
  ajaxUrl: string
  nonce: string
  state: unknown
  locale: string
  returnUrl?: string
}

declare global {
  interface Window {
    GetaddshareAdmin?: WordPressStudioBootstrap
  }
}

const MOBILE_DOCK_POSITION = 'bottom-center' as const

const TABS: Array<{
  mode: WidgetMode
  icon: typeof Share2
  title: string
  description: string
}> = [
  { mode: 'share', icon: Share2, title: 'Teilen', description: 'Einen Beitrag in Netzwerken verbreiten.' },
  { mode: 'follow', icon: Link2, title: 'Verlinken', description: 'Direkt zu deinen eigenen Profilen führen.' },
  { mode: 'contact', icon: Mail, title: 'Kontaktformular', description: 'Nachrichten direkt per E-Mail erhalten.' },
]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasShareModeConflict(saved: unknown) {
  if (!isRecord(saved) || !isRecord(saved.enabled)) return false
  return saved.enabled.share === true && saved.enabled.follow === true
}

function mergeState(saved: unknown, independentWidgets = false): StudioState {
  const fallback: StudioState = {
    share: DEFAULT_WIDGET_OPTIONS,
    follow: DEFAULT_PROFILE_WIDGET_OPTIONS,
    contact: DEFAULT_CONTACT_OPTIONS,
    enabled: { share: false, follow: false, contact: false },
  }
  if (!isRecord(saved)) return fallback

  const enabled = isRecord(saved.enabled) ? saved.enabled : {}
  const shareEnabled = enabled.share === true
  const followEnabled = enabled.follow === true
  return {
    share: isRecord(saved.share)
      ? ({ ...DEFAULT_WIDGET_OPTIONS, ...saved.share } as WidgetOptions)
      : fallback.share,
    follow: isRecord(saved.follow)
      ? ({ ...DEFAULT_PROFILE_WIDGET_OPTIONS, ...saved.follow } as ProfileWidgetOptions)
      : fallback.follow,
    contact: isRecord(saved.contact)
      ? ({ ...DEFAULT_CONTACT_OPTIONS, ...saved.contact } as ContactOptions)
      : fallback.contact,
    enabled: {
      share: shareEnabled && (independentWidgets || !followEnabled),
      follow: followEnabled && (independentWidgets || !shareEnabled),
      contact: enabled.contact === true,
    },
  }
}

export function WpStudio() {
  const { setLocale, t } = useLanguage()
  const [siteLocale, setSiteLocale] = useState<Locale>('en')
  const [mode, setMode] = useState<WidgetMode>('share')
  const [state, setState] = useState<StudioState>(() => mergeState(null))
  const [connected, setConnected] = useState<ConnectionState>('waiting')
  const [independentWidgets, setIndependentWidgets] = useState(false)
  const [wpConfig, setWpConfig] = useState<WordPressStudioBootstrap | null>(null)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [activationWarning, setActivationWarning] = useState(false)
  const [conflictingMode, setConflictingMode] = useState<'share' | 'follow' | null>(null)
  const [dirty, setDirty] = useState(false)
  const [content, setContent] = useState<ShareContent | null>(null)
  const [returnUrl, setReturnUrl] = useState<string | null>(null)
  const parentOrigin = useRef<string | null>(null)

  useEffect(() => {
    setContent(getCurrentPageContext())
  }, [])

  useEffect(() => {
    if (window.parent === window) return

    const studioRoot = document.querySelector<HTMLElement>('[data-wp-studio-root]')
    if (!studioRoot) return

    let animationFrame = 0
    let lastHeight = 0
    let parentOrigin = '*'
    try {
      if (document.referrer) parentOrigin = new URL(document.referrer).origin
    } catch {
      parentOrigin = '*'
    }

    const reportHeight = () => {
      window.cancelAnimationFrame(animationFrame)
      animationFrame = window.requestAnimationFrame(() => {
        const height = Math.ceil(
          Math.max(studioRoot.scrollHeight, studioRoot.getBoundingClientRect().height),
        )
        if (height === lastHeight) return
        lastHeight = height
        window.parent.postMessage({ type: 'getaddshare:studio-resize', height }, parentOrigin)
      })
    }

    const observer = new ResizeObserver(reportHeight)
    observer.observe(studioRoot)
    observer.observe(document.body)
    window.addEventListener('resize', reportHeight)
    reportHeight()

    return () => {
      window.cancelAnimationFrame(animationFrame)
      observer.disconnect()
      window.removeEventListener('resize', reportHeight)
    }
  }, [])

  useEffect(() => {
    const bootstrap = window.GetaddshareAdmin
    if (bootstrap?.ajaxUrl && bootstrap.nonce) {
      setState(mergeState(bootstrap.state))
      setActivationWarning(hasShareModeConflict(bootstrap.state))
      setWpConfig(bootstrap)
      setReturnUrl(window.parent === window ? bootstrap.returnUrl || null : null)
      setConnected('ready')
      return
    }

    const hashConfig = readHashConfig()
    if (hashConfig) {
      const controller = new AbortController()
      const loadUrl = `${hashConfig.ajaxUrl}${hashConfig.ajaxUrl.includes('?') ? '&' : '?'}action=getaddshare_load&nonce=${encodeURIComponent(hashConfig.nonce)}`

      void fetch(loadUrl, { credentials: 'same-origin', signal: controller.signal })
        .then(async (response) => ({ response, result: await response.json() }))
        .then(({ response, result }) => {
          if (!response.ok || result?.success !== true) throw new Error('load failed')
          const loadedState = isRecord(result.data) ? result.data.state : null
          setState(mergeState(loadedState))
          setActivationWarning(hasShareModeConflict(loadedState))
          setWpConfig(hashConfig)
          setConnected('ready')
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === 'AbortError') return
          setConnected('error')
        })

      return () => controller.abort()
    }

    if (window.parent === window) {
      setConnected('standalone')
      return
    }

    let expectedParentOrigin: string | null = null
    try {
      expectedParentOrigin = document.referrer ? new URL(document.referrer).origin : null
    } catch {
      expectedParentOrigin = null
    }

    let ping = 0
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent || !isRecord(event.data)) return
      if (expectedParentOrigin && event.origin !== expectedParentOrigin) return

      if (event.data.type === 'getaddshare:init') {
        window.clearInterval(ping)
        parentOrigin.current = event.origin
        setReturnUrl(null)
        const independent = event.data.independentWidgets === true
        setIndependentWidgets(independent)
        setState(mergeState(event.data.state, independent))
        setActivationWarning(!independent && hasShareModeConflict(event.data.state))
        if (typeof event.data.locale === 'string' && isLocale(event.data.locale)) {
          setSiteLocale(event.data.locale)
          setLocale(event.data.locale)
        }
        setConnected('ready')
        setDirty(false)
      }

      if (event.data.type === 'getaddshare:saved') {
        setStatus(event.data.ok === true ? 'saved' : 'error')
        if (event.data.ok === true) setDirty(false)
      }
    }

    window.addEventListener('message', onMessage)
    let attempts = 0
    ping = window.setInterval(() => {
      attempts += 1
      window.parent.postMessage({ type: 'getaddshare:ready' }, expectedParentOrigin ?? '*')
      if (attempts >= 20) window.clearInterval(ping)
    }, 400)
    window.parent.postMessage({ type: 'getaddshare:ready' }, expectedParentOrigin ?? '*')

    return () => {
      window.removeEventListener('message', onMessage)
      window.clearInterval(ping)
    }
  }, [])

  useEffect(() => {
    if (!wpConfig || !isLocale(wpConfig.locale)) return
    setSiteLocale(wpConfig.locale)
    setLocale(wpConfig.locale)
  }, [wpConfig, setLocale])

  const update = useCallback(<K extends keyof StudioState>(key: K, value: StudioState[K]) => {
    setState((current) => ({ ...current, [key]: value }))
    setDirty(true)
    setStatus('idle')
  }, [])

  const shareOptions = useMemo<WidgetOptions>(
    () => ({ ...state.share, position: { ...state.share.position, mobile: MOBILE_DOCK_POSITION } }),
    [state.share],
  )
  const followOptions = useMemo<ProfileWidgetOptions>(
    () => ({ ...state.follow, position: { ...state.follow.position, mobile: MOBILE_DOCK_POSITION } }),
    [state.follow],
  )
  const contactOptions = useMemo<ContactOptions>(
    () => ({ ...state.contact, endpoint: '' }),
    [state.contact],
  )

  function toggleEnabled(target: WidgetMode, value: boolean) {
    const nextEnabled = { ...state.enabled, [target]: value }
    const hasConflict = !independentWidgets && nextEnabled.share && nextEnabled.follow

    update('enabled', nextEnabled)
    setActivationWarning(hasConflict)

    if (!hasConflict) {
      setConflictingMode(null)
    } else if (target === 'share' || target === 'follow') {
      setConflictingMode(target)
    } else {
      setConflictingMode((current) => current ?? 'follow')
    }
  }

  function save() {
    if (connected !== 'ready') return
    if (!independentWidgets && state.enabled.share && state.enabled.follow) {
      setActivationWarning(true)
      setConflictingMode((current) => current ?? 'follow')
      setStatus('conflict')
      return
    }

    const configurations: Record<WidgetMode, EmbedConfiguration> = {
      share: { mode: 'share', options: shareOptions },
      follow: { mode: 'follow', options: followOptions },
      contact: { mode: 'contact', options: contactOptions },
    }
    const widgets = Object.fromEntries(
      (Object.keys(configurations) as WidgetMode[]).map((key) => [
        key,
        {
          enabled: state.enabled[key],
          attributes: getEmbedAttributes(configurations[key], siteLocale),
        },
      ]),
    )
    const savedState = {
      share: shareOptions,
      follow: followOptions,
      contact: contactOptions,
      enabled: state.enabled,
    }

    setStatus('saving')
    if (parentOrigin.current) {
      window.parent.postMessage(
        { type: 'getaddshare:save', state: savedState, widgets },
        parentOrigin.current,
      )
      return
    }

    const bootstrap = wpConfig
    if (!bootstrap) {
      setStatus('error')
      return
    }

    const body = new URLSearchParams({
      action: 'getaddshare_save',
      nonce: bootstrap.nonce,
      state: JSON.stringify(savedState),
      widgets: JSON.stringify(widgets),
    })
    void fetch(bootstrap.ajaxUrl, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      body,
    })
      .then(async (response) => ({ response, result: await response.json() }))
      .then(({ response, result }) => {
        const ok = response.ok && result?.success === true
        if (ok) setDirty(false)
        setStatus(ok ? 'saved' : 'error')
      })
      .catch(() => setStatus('error'))
  }

  const activeTab = TABS.find((tab) => tab.mode === mode) ?? TABS[0]

  return (
    <div data-wp-studio-root className="flex flex-col bg-background text-foreground">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
  <BrandLogo className="w-32 shrink-0 sm:w-40" />
          <div className="leading-tight">
            <p className="text-sm font-semibold sm:text-base">{t('Widget-Studio')}</p>
            <p className="text-sm text-muted-foreground">
              {t('Gestalte deine Widgets und aktiviere sie mit einem Klick.')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {returnUrl && (
            <a
              className="inline-flex h-10 items-center rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              href={returnUrl}
            >
              {t('Zurück zur WordPress-Übersicht')}
            </a>
          )}
          <SaveControls
            connected={connected}
            dirty={dirty}
            onSave={save}
            status={status}
          />
        </div>
      </header>

      <main className="flex-1 px-4 py-5 sm:px-6">
        {connected === 'standalone' && (
          <div
            className="mb-4 flex items-start gap-2 rounded-xl border border-border bg-muted px-4 py-3 text-sm leading-relaxed"
            role="status"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>
              {t('Dieses Studio wird in einer CMS-Erweiterung angezeigt. Außerhalb kannst du es testen, aber nicht speichern.')}
            </span>
          </div>
        )}

        {activationWarning && (
          <div
            id="widget-activation-warning"
            className="mb-4 flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm leading-relaxed text-foreground"
            role="alert"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
            <span>
              {t('Teilen und Verlinken können nicht gleichzeitig aktiviert werden. Bitte deaktiviere eine der beiden Funktionen, damit sich die Widgets nicht vermischen. Die zuletzt aktivierte Auswahl ist rot markiert.')}
            </span>
          </div>
        )}

        <section aria-label={t('Widget-Typ')} className="mb-5 grid gap-3 md:grid-cols-3">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const selected = tab.mode === mode
            const active = state.enabled[tab.mode]
            return (
              <div
                className={cn(
                  'flex min-h-24 flex-col gap-3 rounded-2xl border p-3 transition-colors sm:p-4',
                  conflictingMode === tab.mode
                    ? 'border-destructive/60 bg-destructive/5'
                    : selected
                      ? 'border-primary/50 bg-primary/5'
                      : 'border-border bg-card',
                )}
                key={tab.mode}
              >
                <button
                  aria-pressed={selected}
                  className="flex items-center gap-3 rounded-xl text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => setMode(tab.mode)}
                  type="button"
                >
                  <span
                    className={cn(
                      'flex size-10 shrink-0 items-center justify-center rounded-xl',
                      selected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold sm:text-base">{t(tab.title)}</span>
                    <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                      {t(tab.description)}
                    </span>
                  </span>
                </button>
                <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-border pt-3 text-sm font-medium">
                  <span>{active ? t('Auf der Website aktiv') : t('Auf der Website ausgeblendet')}</span>
                  <input
                    aria-describedby={conflictingMode === tab.mode ? 'widget-activation-warning' : undefined}
                    aria-invalid={conflictingMode === tab.mode || undefined}
                    checked={active}
                    className={cn(
                      'size-5 shrink-0',
                      conflictingMode === tab.mode ? 'accent-destructive' : 'accent-primary',
                    )}
                    onChange={(event) => toggleEnabled(tab.mode, event.target.checked)}
                    type="checkbox"
                  />
                </label>
              </div>
            )
          })}
        </section>

        <div className="grid items-start gap-4 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-6">
          {mode === 'contact' ? (
            <ContactSettings hideEndpoint onChange={(next) => update('contact', next)} options={contactOptions} />
          ) : (
            <AddthisSettings
              key={mode}
              mode={mode}
              onOptionsChange={(next) => update('share', next)}
              onProfileOptionsChange={(next) => update('follow', next)}
              options={shareOptions}
              profileOptions={followOptions}
            />
          )}
          <div className="min-w-0">
            <div className="lg:tall:sticky lg:tall:top-4">
              <p className="mb-2 text-sm font-medium text-muted-foreground">
                {t('Vorschau')}: {t(activeTab.title)}
              </p>
              <AddthisPreview
                contactOptions={contactOptions}
                content={content}
                mode={mode}
                onShare={() => {}}
                options={shareOptions}
                profileOptions={followOptions}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

function SaveControls({
  connected,
  dirty,
  onSave,
  status,
}: {
  connected: ConnectionState
  dirty: boolean
  onSave: () => void
  status: SaveStatus
}) {
  const { t } = useLanguage()
  const disabled = connected !== 'ready' || status === 'saving'

  return (
    <div className="flex items-center gap-3">
      <span
        aria-live="polite"
        className={cn(
          'text-sm',
          status === 'conflict' || status === 'error' ? 'text-destructive' : 'text-muted-foreground',
        )}
        role="status"
      >
        {connected === 'error' && t('Verbindung zur CMS-Erweiterung fehlgeschlagen. Bitte lade die Seite neu.')}
        {connected === 'ready' && status === 'saved' && !dirty && (
          <span className="inline-flex items-center gap-1 text-foreground">
            <Check aria-hidden="true" className="size-4 text-primary" />
            {t('Gespeichert')}
          </span>
        )}
        {connected === 'ready' && status === 'error' && t('Speichern fehlgeschlagen')}
        {connected === 'ready' && status === 'conflict' &&
          t('Speichern nicht möglich: Bitte nur Teilen oder Verlinken aktivieren.')}
        {connected === 'ready' && dirty && status !== 'saving' && status !== 'conflict' &&
          t('Ungespeicherte Änderungen')}
      </span>
      <button
        className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        disabled={disabled}
        onClick={onSave}
        type="button"
      >
        {status === 'saving' ? (
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <Save aria-hidden="true" className="size-4" />
        )}
        {t('Einstellungen speichern')}
      </button>
    </div>
  )
}
