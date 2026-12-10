'use client'

import { Check, ChevronLeft, ChevronRight, Loader2, Mail, RefreshCw, Star, Upload, X } from 'lucide-react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'

import {
  CONTACT_MAX_UPLOAD_MB,
  DEFAULT_BUBBLE_PHRASES,
  isReadableOnAccent,
  type ContactField,
  type ContactOptions,
} from '@/components/contact-form-model'
import { safeExternalUrl } from '@/components/addthis-model'
import { FormSelect } from '@/components/form-select'
import { translate, type Locale } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type FieldValue = string | string[] | File | null
type FormData_ = Record<string, FieldValue>
type Translate = (source: string, values?: Record<string, string | number>) => string

const GROUP_TYPES = new Set(['checkboxes', 'radio', 'matrix', 'rating', 'name', 'address', 'signature'])
const INPUT_CLASS =
  'h-11 w-full rounded-lg border border-border bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function str(value: FieldValue | undefined) {
  return typeof value === 'string' ? value : ''
}

function list(value: FieldValue | undefined) {
  return Array.isArray(value) ? value : []
}

function splitPages(fields: ContactField[]) {
  const pages: ContactField[][] = [[]]
  const titles: string[] = ['']
  for (const field of fields) {
    if (field.type === 'page') {
      pages.push([])
      titles.push(field.label)
    } else {
      pages[pages.length - 1].push(field)
    }
  }
  return { pages, titles }
}

function validatePage(fields: ContactField[], data: FormData_, t: Translate) {
  const errors: Record<string, string> = {}
  const required = t('Dieses Feld ist erforderlich.')

  for (const field of fields) {
    const { id, type } = field
    let message = ''
    let empty = false

    if (type === 'name') empty = !str(data[`${id}_first`]).trim() || !str(data[`${id}_last`]).trim()
    else if (type === 'address')
      empty = !str(data[`${id}_street`]).trim() || !str(data[`${id}_zip`]).trim() || !str(data[`${id}_city`]).trim()
    else if (type === 'checkboxes') empty = list(data[id]).length === 0
    else if (type === 'matrix') empty = field.rows.some((_, index) => !str(data[`${id}_${index}`]))
    else if (type === 'file') empty = !(data[id] instanceof File)
    else if (type === 'rating') empty = Number(str(data[id])) < 1
    else if (type === 'section' || type === 'media' || type === 'page') continue
    else empty = !str(data[id]).trim()

    if (empty && field.required) message = required
    if (!message && !empty) {
      const value = str(data[id]).trim()
      if (type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) message = t('Bitte gib eine gültige E-Mail-Adresse ein.')
      if ((type === 'number' || type === 'price') && !Number.isFinite(Number(value))) message = t('Bitte gib eine gültige Zahl ein.')
      if (type === 'phone' && !/^[0-9 +().\/-]{5,40}$/.test(value)) message = t('Bitte gib eine gültige Telefonnummer ein.')
    }
    if (message) errors[id] = message
  }
  return errors
}

type BackendReply = {
  ok: boolean
  status: number
  json: { ok?: boolean; error?: string | null; q?: unknown; t?: unknown } | null
}
type Entry = [string, string | File]

function parentTarget() {
  try {
    if (document.referrer) return new URL(document.referrer).origin
  } catch {
    return '*'
  }
  return '*'
}

// The widget runs in an iframe on our domain, so the host page's loader performs the request
// to process_mail.php (same origin as the page, by default in the same folder).
function callBackend(kind: 'captcha' | 'submit', entries: Entry[], customEndpoint: string): Promise<BackendReply> {
  const failed: BackendReply = { ok: false, status: 0, json: null }

  if (window.parent === window) {
    return (async () => {
      try {
        const url = new URL(customEndpoint || 'process_mail.php', window.location.href)
        let init: RequestInit = { cache: 'no-store' }
        if (kind === 'captcha') {
          url.searchParams.set('captcha', '1')
        } else {
          const body = new FormData()
          entries.forEach(([key, value]) => body.append(key, value))
          init = { method: 'POST', body }
        }
        const response = await fetch(url.toString(), init)
        const json = (await response.json().catch(() => null)) as BackendReply['json']
        return { ok: response.ok, status: response.status, json }
      } catch {
        return failed
      }
    })()
  }

  return new Promise((resolve) => {
    const id = Math.random().toString(36).slice(2)
    const timer = window.setTimeout(() => finish(failed), 20000)

    function finish(reply: BackendReply) {
      window.clearTimeout(timer)
      window.removeEventListener('message', onMessage)
      resolve(reply)
    }

    function onMessage(event: MessageEvent) {
      if (event.source !== window.parent) return
      const message = event.data as { type?: unknown; id?: unknown; ok?: unknown; status?: unknown; json?: unknown } | null
      if (message?.type !== 'addthis:contact-response' || message.id !== id) return
      finish({
        ok: message.ok === true,
        status: typeof message.status === 'number' ? message.status : 0,
        json: (message.json ?? null) as BackendReply['json'],
      })
    }

    window.addEventListener('message', onMessage)
    window.parent.postMessage({ type: 'addthis:contact-request', id, kind, entries }, parentTarget())
  })
}

export function ContactWidget({
  options,
  locale = 'de',
  preview,
}: {
  options: ContactOptions
  locale?: Locale
  preview?: { viewport: 'desktop' | 'mobile' }
}) {
  const t: Translate = (source, values) => translate(locale, source, values)
  const contained = Boolean(preview)
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [data, setData] = useState<FormData_>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle')
  const [statusMessage, setStatusMessage] = useState('')
  const [hostUrl, setHostUrl] = useState('')
  const [captcha, setCaptcha] = useState<{ question: string; token: string } | null>(null)
  const [captchaState, setCaptchaState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle')
  const [captchaAnswer, setCaptchaAnswer] = useState('')
  const [captchaError, setCaptchaError] = useState('')
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>(preview?.viewport ?? 'desktop')
  const openedAt = useRef(0)
  const honeypot = useRef<HTMLInputElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  const launcherRef = useRef<HTMLButtonElement>(null)

  const { pages, titles } = useMemo(() => splitPages(options.fields), [options.fields])
  const lastStep = pages.length - 1
  const onAccent = isReadableOnAccent(options.accent)
  const accentStyle: CSSProperties = { backgroundColor: options.accent, color: onAccent }
  const titleId = 'contact-widget-title'
  const position = viewport === 'mobile' ? options.position.mobile : options.position.desktop

  useEffect(() => {
    if (preview) setViewport(preview.viewport)
  }, [preview])

  const notifyParent = useCallback(
    (isOpen: boolean) => {
      if (contained || window.parent === window) return
      window.parent.postMessage({ type: 'addthis:contact-open', open: isOpen }, parentTarget())
    },
    [contained],
  )

  useEffect(() => {
    if (contained || window.parent === window) return
    function receive(event: MessageEvent) {
      if (event.source !== window.parent) return
      const message = event.data as { type?: unknown; url?: unknown; viewport?: unknown } | null
      if (message?.type === 'addthis:page-context' && typeof message.url === 'string') {
        setHostUrl(safeExternalUrl(message.url) ?? '')
      }
      if (message?.type === 'addthis:viewport' && (message.viewport === 'mobile' || message.viewport === 'desktop')) {
        setViewport(message.viewport)
      }
    }
    window.addEventListener('message', receive)
    window.parent.postMessage({ type: 'addthis:request-context' }, '*')
    window.parent.postMessage({ type: 'addthis:request-viewport' }, '*')
    return () => window.removeEventListener('message', receive)
  }, [contained])

  const close = useCallback(() => {
    setOpen(false)
    notifyParent(false)
    if (status === 'success') {
      setStatus('idle')
      setData({})
      setStep(0)
      setConsent(false)
      setCaptcha(null)
      setCaptchaAnswer('')
    }
    launcherRef.current?.focus()
  }, [notifyParent, status])

  useEffect(() => {
    if (!open) return
    dialogRef.current?.focus()
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (document.querySelector('[data-slot="select-content"]')) return
      close()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [open, close])

  async function loadCaptcha() {
    setCaptchaAnswer('')
    setCaptchaError('')
    if (!options.captcha) return

    if (preview) {
      const first = 2 + Math.floor(Math.random() * 11)
      const second = 2 + Math.floor(Math.random() * 8)
      setCaptcha({ question: `${first} + ${second}`, token: String(first + second) })
      setCaptchaState('ready')
      return
    }

    setCaptchaState('loading')
    const reply = await callBackend('captcha', [], options.endpoint)
    const result = reply.json
    if (reply.ok && result?.ok && typeof result.q === 'string' && typeof result.t === 'string') {
      setCaptcha({ question: result.q, token: result.t })
      setCaptchaState('ready')
    } else {
      setCaptcha(null)
      setCaptchaState('error')
      setCaptchaError(backendProblem(reply))
    }
  }

  function backendProblem(reply: BackendReply) {
    if (reply.status === 404 && !reply.json) {
      return t('Die Datei process_mail.php wurde nicht gefunden. Lade sie in denselben Ordner wie diese Seite hoch.')
    }
    if (reply.status === 403) {
      if (reply.json?.error) {
        return `${t('Der Server hat die Anfrage abgelehnt. Lade die process_mail.php neu herunter und ersetze die alte Datei.')} (${reply.json.error})`
      }
      return t('Dein Webserver hat die Anfrage blockiert (Fehler 403). Prüfe die Dateirechte der process_mail.php oder eine Firewall (z. B. ModSecurity) bei deinem Hoster.')
    }
    return ''
  }

  function openDialog() {
    openedAt.current = Date.now()
    void loadCaptcha()
    notifyParent(true)
    // Give the host page a moment to enlarge the iframe before the dialog renders.
    window.setTimeout(() => setOpen(true), contained ? 0 : 80)
  }

  function setValue(key: string, value: FieldValue) {
    setData((current) => ({ ...current, [key]: value }))
    const fieldId = key.split('_')[0]
    if (errors[fieldId]) {
      setErrors((current) => {
        const next = { ...current }
        delete next[fieldId]
        return next
      })
    }
  }

  function goNext() {
    const found = validatePage(pages[step], data, t)
    setErrors(found)
    if (Object.keys(found).length === 0) setStep(step + 1)
  }

  async function submit() {
    const found: Record<string, string> = {}
    let firstInvalidStep = -1
    pages.forEach((page, index) => {
      const pageErrors = validatePage(page, data, t)
      if (Object.keys(pageErrors).length > 0 && firstInvalidStep === -1) firstInvalidStep = index
      Object.assign(found, pageErrors)
    })
    setErrors(found)
    const consentMissing = options.consentEnabled && !consent
    setConsentError(consentMissing ? t('Bitte bestätige die Einwilligung.') : '')

    let captchaMessage = ''
    if (options.captcha) {
      const answer = captchaAnswer.trim()
      if (!captcha) captchaMessage = t('Die Rechenaufgabe konnte nicht geladen werden.')
      else if (!answer) captchaMessage = t('Bitte löse die Rechenaufgabe.')
      else if (preview && answer !== captcha.token) {
        captchaMessage = t('Das Ergebnis stimmt nicht.')
      }
    }
    setCaptchaError(captchaMessage)

    if (firstInvalidStep !== -1) {
      setStep(firstInvalidStep)
      return
    }
    if (consentMissing || captchaMessage) return

    if (preview) {
      setStatus('sending')
      window.setTimeout(() => setStatus('success'), 700)
      return
    }

    const entries: Entry[] = []
    for (const [key, value] of Object.entries(data)) {
      if (value instanceof File) entries.push([key, value])
      else if (Array.isArray(value)) value.forEach((item) => entries.push([`${key}[]`, item]))
      else if (typeof value === 'string') entries.push([key, value])
    }
    entries.push(['_hp', honeypot.current?.value ?? ''])
    entries.push(['_t', String(Date.now() - openedAt.current)])
    entries.push(['_page', hostUrl])
    if (options.consentEnabled) entries.push(['_consent', '1'])
    if (options.captcha && captcha) {
      entries.push(['_cap', captcha.token])
      entries.push(['_capa', captchaAnswer.trim()])
    }

    setStatus('sending')
    const reply = await callBackend('submit', entries, options.endpoint)
    if (reply.ok && reply.json?.ok) {
      setStatus('success')
    } else if (reply.json?.error === 'Captcha invalid') {
      setStatus('idle')
      await loadCaptcha()
      setCaptchaError(t('Das Ergebnis stimmt nicht. Bitte löse die neue Aufgabe.'))
    } else {
      setStatus('error')
      setStatusMessage(backendProblem(reply) || t(options.errorMessage))
      void loadCaptcha()
    }
  }

  const currentFields = pages[step] ?? []
  const sending = status === 'sending'
  const customPhrases = options.bubblePhrases.map((phrase) => phrase.trim()).filter(Boolean)
  const bubblePhrases = (customPhrases.length > 0 ? customPhrases : DEFAULT_BUBBLE_PHRASES).map((phrase) => t(phrase))

  return (
    <div
      className={cn(
        contained ? 'pointer-events-none absolute inset-0 overflow-hidden' : 'fixed inset-0',
        !open && !contained && 'flex items-center p-2',
      )}
    >
      {!open && (
        <div
          className={cn(
            'flex items-center gap-2',
            position === 'bottom-right' && 'flex-row-reverse',
            contained ? 'pointer-events-none absolute bottom-5 max-w-[calc(100%-2.5rem)]' : 'w-full',
            contained && (position === 'bottom-left' ? 'left-5' : 'right-5'),
          )}
        >
          <button
            ref={launcherRef}
            aria-haspopup="dialog"
            aria-label={t(options.title) || t('Kontaktformular öffnen')}
            className={cn(
              'pointer-events-auto flex size-14 shrink-0 items-center justify-center shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              options.shape === 'circle' ? 'rounded-full' : options.shape === 'rounded' ? 'rounded-2xl' : 'rounded-md',
            )}
            onClick={openDialog}
            style={accentStyle}
            type="button"
          >
            <Mail aria-hidden="true" className="size-6" />
          </button>

          {options.bubble && (
            <button
              aria-hidden="true"
              className="pointer-events-auto relative grid min-h-12 min-w-0 flex-1 items-center rounded-2xl border border-border bg-card px-4 py-2 text-start text-sm font-semibold text-card-foreground shadow-md transition-shadow hover:shadow-lg"
              onClick={openDialog}
              style={{ maxWidth: 220 }}
              tabIndex={-1}
              type="button"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute top-1/2 size-3 -translate-y-1/2 rotate-45 bg-card',
                  position === 'bottom-right' ? '-right-1.5 border-r border-t border-border' : '-left-1.5 border-b border-l border-border',
                )}
              />
              {bubblePhrases.map((phrase, index) => (
                <span
                  className="getaddshare-prompt-cycle relative col-start-1 row-start-1 text-pretty leading-snug"
                  key={phrase}
                  style={{ animationDelay: `${index * 3}s` }}
                >
                  {phrase}
                </span>
              ))}
            </button>
          )}
        </div>
      )}

      {open && (
        <div
          className={cn(
            'pointer-events-auto flex items-end justify-center bg-foreground/45 p-3 backdrop-blur-[3px] sm:items-center',
            contained ? 'absolute inset-0' : 'fixed inset-0',
          )}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close()
          }}
        >
          <div
            ref={dialogRef}
            aria-labelledby={titleId}
            aria-modal="true"
            className="@container relative flex max-h-full w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl focus-visible:outline-none"
            role="dialog"
            tabIndex={-1}
          >
            <header className="flex items-start justify-between gap-3 border-b border-border p-5">
              <div className="min-w-0">
                <h2 className="text-balance text-lg font-semibold leading-snug" id={titleId}>
                  {t(options.title) || t('Kontaktformular öffnen')}
                </h2>
                {options.intro && status !== 'success' && (
                  <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">{t(options.intro)}</p>
                )}
              </div>
              <button
                aria-label={t('Schließen')}
                className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={close}
                type="button"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </header>

            {status === 'success' ? (
              <div className="flex flex-col items-center gap-3 overflow-y-auto p-8 text-center" role="status">
                <span className="flex size-14 items-center justify-center rounded-full" style={accentStyle}>
                  <Check aria-hidden="true" className="size-7" />
                </span>
                <h3 className="text-xl font-semibold">{t(options.successTitle)}</h3>
                <p className="max-w-sm text-pretty text-sm leading-relaxed text-muted-foreground">
                  {t(options.successMessage)}
                </p>
                <button
                  className="mt-2 h-11 rounded-lg px-5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  onClick={close}
                  style={accentStyle}
                  type="button"
                >
                  {t('Schließen')}
                </button>
              </div>
            ) : (
              <form
                className="flex min-h-0 flex-1 flex-col"
                noValidate
                onSubmit={(event) => {
                  event.preventDefault()
                  if (step < lastStep) goNext()
                  else void submit()
                }}
              >
                <div className="flex-1 overflow-y-auto p-5">
                  {lastStep > 0 && (
                    <div className="mb-4">
                      <p className="text-sm font-medium text-muted-foreground">
                        {t('Schritt {current} von {total}', { current: step + 1, total: lastStep + 1 })}
                        {titles[step] ? ` · ${t(titles[step])}` : ''}
                      </p>
                      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-[width] duration-300"
                          style={{ width: `${((step + 1) / (lastStep + 1)) * 100}%`, backgroundColor: options.accent }}
                        />
                      </div>
                    </div>
                  )}

                  <input
                    ref={honeypot}
                    aria-hidden="true"
                    autoComplete="off"
                    className="absolute -left-[9999px] size-px opacity-0"
                    name="website"
                    tabIndex={-1}
                    type="text"
                  />

                  <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
                    {currentFields.map((field) => (
                      <div className={cn(!field.half && '@md:col-span-2')} key={field.id}>
                        <FieldBlock error={errors[field.id]} field={field} t={t}>
                          <FieldControl
                            accent={options.accent}
                            data={data}
                            error={errors[field.id]}
                            field={field}
                            setError={(message) => setErrors((current) => ({ ...current, [field.id]: message }))}
                            setValue={setValue}
                            t={t}
                          />
                        </FieldBlock>
                      </div>
                    ))}
                  </div>

                  {step === lastStep && options.captcha && (
                    <div className="mt-5">
                      <label className="block text-sm font-medium" htmlFor="cf-captcha">
                        {t('Sicherheitsfrage')}
                        <span aria-hidden="true" className="ms-0.5 text-destructive">
                          *
                        </span>
                      </label>
                      <div className="mt-1.5 flex items-center gap-3">
                        <span
                          className="flex h-11 min-w-28 items-center justify-center whitespace-nowrap rounded-lg bg-muted px-4 text-base font-semibold tabular-nums"
                          id="cf-captcha-question"
                        >
                          {captchaState === 'loading' ? (
                            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                          ) : captcha ? (
                            `${captcha.question} =`
                          ) : (
                            '–'
                          )}
                        </span>
                        <input
                          aria-describedby={captchaError ? 'cf-captcha-error' : 'cf-captcha-question'}
                          aria-invalid={captchaError ? true : undefined}
                          autoComplete="off"
                          className={cn(INPUT_CLASS, 'max-w-28', captchaError && 'border-destructive')}
                          id="cf-captcha"
                          inputMode="numeric"
                          maxLength={3}
                          onChange={(event) => {
                            setCaptchaAnswer(event.target.value.replace(/\D/g, ''))
                            if (captchaError) setCaptchaError('')
                          }}
                          value={captchaAnswer}
                        />
                        <button
                          aria-label={t('Neue Aufgabe laden')}
                          className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          onClick={() => void loadCaptcha()}
                          type="button"
                        >
                          <RefreshCw aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                      {(captchaError || captchaState === 'error') && (
                        <p className="mt-1.5 text-sm text-destructive" id="cf-captcha-error" role="alert">
                          {captchaError || t('Die Rechenaufgabe konnte nicht geladen werden.')}
                        </p>
                      )}
                    </div>
                  )}

                  {step === lastStep && options.consentEnabled && (
                    <div className="mt-5">
                      <label className="flex items-start gap-3 text-sm leading-relaxed">
                        <input
                          checked={consent}
                          className="mt-1 size-4 shrink-0"
                          onChange={(event) => {
                            setConsent(event.target.checked)
                            if (event.target.checked) setConsentError('')
                          }}
                          style={{ accentColor: options.accent }}
                          type="checkbox"
                        />
                        <span>
                          {t(options.consentText)}
                          {safeExternalUrl(options.privacyUrl) && (
                            <>
                              {' '}
                              <a
                                className="font-medium underline underline-offset-2"
                                href={safeExternalUrl(options.privacyUrl) ?? undefined}
                                rel="noopener noreferrer"
                                target="_blank"
                              >
                                {t('Datenschutzerklärung')}
                              </a>
                            </>
                          )}
                        </span>
                      </label>
                      {consentError && (
                        <p className="mt-1.5 text-sm text-destructive" role="alert">
                          {consentError}
                        </p>
                      )}
                    </div>
                  )}

                  {status === 'error' && (
                    <p className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm leading-relaxed text-destructive" role="alert">
                      {statusMessage}
                    </p>
                  )}
                  {preview && step === lastStep && (
                    <p className="mt-4 text-sm text-muted-foreground">{t('Vorschau: Es wird nichts gesendet.')}</p>
                  )}
                </div>

                <footer className="flex items-center justify-between gap-3 border-t border-border p-4">
                  {step > 0 ? (
                    <button
                      className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => setStep(step - 1)}
                      type="button"
                    >
                      <ChevronLeft aria-hidden="true" className="size-4 rtl:rotate-180" />
                      {t('Zurück')}
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    className="inline-flex h-11 min-w-32 items-center justify-center gap-2 rounded-lg px-5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70"
                    disabled={sending}
                    style={accentStyle}
                    type="submit"
                  >
                    {sending ? (
                      <>
                        <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                        {t('Wird gesendet …')}
                      </>
                    ) : step < lastStep ? (
                      <>
                        {t('Weiter')}
                        <ChevronRight aria-hidden="true" className="size-4 rtl:rotate-180" />
                      </>
                    ) : (
                      t(options.submitLabel)
                    )}
                  </button>
                </footer>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function FieldBlock({
  field,
  error,
  t,
  children,
}: {
  field: ContactField
  error?: string
  t: Translate
  children: ReactNode
}) {
  if (field.type === 'section') {
    return (
      <div className="border-t border-border pt-4">
        <h3 className="text-base font-semibold">{t(field.label)}</h3>
        {field.help && <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(field.help)}</p>}
      </div>
    )
  }
  if (field.type === 'media') return <>{children}</>

  const labelContent = (
    <>
      {t(field.label)}
      {field.required && (
        <>
          <span aria-hidden="true" className="ms-0.5 text-destructive">
            *
          </span>
          <span className="sr-only"> ({t('Pflichtfeld')})</span>
        </>
      )}
    </>
  )
  const labelClass = 'mb-1.5 block text-sm font-medium'
  const group = GROUP_TYPES.has(field.type)

  return (
    <div>
      {group ? (
        <fieldset aria-describedby={error ? `${field.id}-error` : undefined}>
          <legend className={labelClass}>{labelContent}</legend>
          {children}
        </fieldset>
      ) : (
        <>
          <label className={labelClass} htmlFor={`cf-${field.id}`}>
            {labelContent}
          </label>
          {children}
        </>
      )}
      {field.help && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(field.help)}</p>}
      {error && (
        <p className="mt-1.5 text-sm text-destructive" id={`${field.id}-error`} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

function FieldControl({
  field,
  data,
  setValue,
  setError,
  error,
  accent,
  t,
}: {
  field: ContactField
  data: FormData_
  setValue: (key: string, value: FieldValue) => void
  setError: (message: string) => void
  error?: string
  accent: string
  t: Translate
}) {
  const { id, type } = field
  const inputId = `cf-${id}`
  const invalid = error ? true : undefined
  const common = {
    id: inputId,
    'aria-invalid': invalid,
    'aria-describedby': error ? `${id}-error` : undefined,
    className: cn(INPUT_CLASS, error && 'border-destructive'),
  }

  switch (type) {
    case 'text':
      return <input {...common} onChange={(e) => setValue(id, e.target.value)} placeholder={t(field.placeholder)} type="text" value={str(data[id])} />
    case 'email':
      return <input {...common} autoComplete="email" inputMode="email" onChange={(e) => setValue(id, e.target.value)} placeholder={t(field.placeholder)} type="email" value={str(data[id])} />
    case 'phone':
      return <input {...common} autoComplete="tel" inputMode="tel" onChange={(e) => setValue(id, e.target.value)} placeholder={t(field.placeholder)} type="tel" value={str(data[id])} />
    case 'number':
      return <input {...common} inputMode="decimal" onChange={(e) => setValue(id, e.target.value)} placeholder={t(field.placeholder)} type="number" value={str(data[id])} />
    case 'price':
      return (
        <div className="relative">
          <input {...common} className={cn(common.className, 'ps-9')} inputMode="decimal" min="0" onChange={(e) => setValue(id, e.target.value)} placeholder={t(field.placeholder) || '0,00'} step="0.01" type="number" value={str(data[id])} />
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-sm text-muted-foreground">
            €
          </span>
        </div>
      )
    case 'date':
      return <input {...common} onChange={(e) => setValue(id, e.target.value)} type="date" value={str(data[id])} />
    case 'time':
      return <input {...common} onChange={(e) => setValue(id, e.target.value)} type="time" value={str(data[id])} />
    case 'paragraph':
      return (
        <textarea
          {...common}
          className={cn(common.className, 'h-auto min-h-28 resize-y py-2.5 leading-relaxed')}
          onChange={(e) => setValue(id, e.target.value)}
          placeholder={t(field.placeholder)}
          rows={4}
          value={str(data[id])}
        />
      )
    case 'dropdown':
      return (
        <FormSelect
          className={cn('h-11 text-base', error && 'border-destructive')}
          describedBy={common['aria-describedby']}
          id={inputId}
          invalid={Boolean(error)}
          onChange={(next) => setValue(id, next)}
          options={[
            { value: '', label: t(field.placeholder) || t('Auswählen …') },
            ...field.options.filter(Boolean).map((option) => ({ value: option, label: option })),
          ]}
          value={str(data[id])}
        />
      )
    case 'radio':
      return (
        <div className="flex flex-col gap-2" role="radiogroup">
          {field.options.map((option, index) => (
            <label className="flex min-h-9 items-center gap-3 text-sm" key={`${option}-${index}`}>
              <input
                checked={str(data[id]) === option}
                className="size-4"
                name={`cf-${id}`}
                onChange={() => setValue(id, option)}
                style={{ accentColor: accent }}
                type="radio"
              />
              {t(option)}
            </label>
          ))}
        </div>
      )
    case 'checkboxes':
      return (
        <div className="flex flex-col gap-2">
          {field.options.map((option, index) => {
            const selected = list(data[id])
            return (
              <label className="flex min-h-9 items-center gap-3 text-sm" key={`${option}-${index}`}>
                <input
                  checked={selected.includes(option)}
                  className="size-4"
                  onChange={(e) =>
                    setValue(id, e.target.checked ? [...selected, option] : selected.filter((item) => item !== option))
                  }
                  style={{ accentColor: accent }}
                  type="checkbox"
                />
                {t(option)}
              </label>
            )
          })}
        </div>
      )
    case 'name':
      return (
        <div className="grid grid-cols-2 gap-2">
          <input aria-label={t('Vorname')} autoComplete="given-name" className={cn(INPUT_CLASS, error && 'border-destructive')} onChange={(e) => setValue(`${id}_first`, e.target.value)} placeholder={t('Vorname')} type="text" value={str(data[`${id}_first`])} />
          <input aria-label={t('Nachname')} autoComplete="family-name" className={cn(INPUT_CLASS, error && 'border-destructive')} onChange={(e) => setValue(`${id}_last`, e.target.value)} placeholder={t('Nachname')} type="text" value={str(data[`${id}_last`])} />
        </div>
      )
    case 'address':
      return (
        <div className="grid grid-cols-6 gap-2">
          <input aria-label={t('Straße und Hausnummer')} autoComplete="street-address" className={cn(INPUT_CLASS, 'col-span-6', error && 'border-destructive')} onChange={(e) => setValue(`${id}_street`, e.target.value)} placeholder={t('Straße und Hausnummer')} type="text" value={str(data[`${id}_street`])} />
          <input aria-label={t('PLZ')} autoComplete="postal-code" className={cn(INPUT_CLASS, 'col-span-2', error && 'border-destructive')} onChange={(e) => setValue(`${id}_zip`, e.target.value)} placeholder={t('PLZ')} type="text" value={str(data[`${id}_zip`])} />
          <input aria-label={t('Ort')} autoComplete="address-level2" className={cn(INPUT_CLASS, 'col-span-4', error && 'border-destructive')} onChange={(e) => setValue(`${id}_city`, e.target.value)} placeholder={t('Ort')} type="text" value={str(data[`${id}_city`])} />
          <input aria-label={t('Land')} autoComplete="country-name" className={cn(INPUT_CLASS, 'col-span-6')} onChange={(e) => setValue(`${id}_country`, e.target.value)} placeholder={t('Land')} type="text" value={str(data[`${id}_country`])} />
        </div>
      )
    case 'rating': {
      const current = Number(str(data[id])) || 0
      return (
        <div className="flex items-center gap-1" role="radiogroup">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              aria-checked={current === value}
              aria-label={t('{value} von {max} Sternen', { value, max: 5 })}
              className="flex size-10 items-center justify-center rounded-lg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              key={value}
              onClick={() => setValue(id, String(value))}
              role="radio"
              type="button"
            >
              <Star
                aria-hidden="true"
                className="size-6"
                style={value <= current ? { fill: accent, color: accent } : undefined}
              />
            </button>
          ))}
        </div>
      )
    }
    case 'matrix':
      return (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-max text-sm">
            <thead>
              <tr className="bg-muted/60">
                <th className="p-2 text-start font-medium" scope="col">
                  <span className="sr-only">{t(field.label)}</span>
                </th>
                {field.options.map((option, index) => (
                  <th className="px-3 py-2 text-center font-medium" key={`${option}-${index}`} scope="col">
                    {t(option)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {field.rows.map((row, rowIndex) => (
                <tr className="border-t border-border" key={`${row}-${rowIndex}`}>
                  <th className="p-2 text-start font-normal" scope="row">
                    {t(row)}
                  </th>
                  {field.options.map((option, optionIndex) => (
                    <td className="px-3 py-2 text-center" key={`${option}-${optionIndex}`}>
                      <input
                        aria-label={`${t(row)}: ${t(option)}`}
                        checked={str(data[`${id}_${rowIndex}`]) === option}
                        className="size-4"
                        name={`cf-${id}-${rowIndex}`}
                        onChange={() => setValue(`${id}_${rowIndex}`, option)}
                        style={{ accentColor: accent }}
                        type="radio"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'file': {
      const file = data[id] instanceof File ? (data[id] as File) : null
      return (
        <div className="flex items-center gap-3">
          <label
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium hover:bg-muted focus-within:ring-2 focus-within:ring-ring"
            htmlFor={inputId}
          >
            <Upload aria-hidden="true" className="size-4" />
            {t('Datei auswählen')}
            <input
              className="sr-only"
              id={inputId}
              onChange={(e) => {
                const selected = e.target.files?.[0] ?? null
                if (selected && selected.size > CONTACT_MAX_UPLOAD_MB * 1024 * 1024) {
                  setValue(id, null)
                  setError(t('Die Datei ist zu groß (max. {size} MB).', { size: CONTACT_MAX_UPLOAD_MB }))
                  e.target.value = ''
                  return
                }
                setValue(id, selected)
              }}
              type="file"
            />
          </label>
          <span className="min-w-0 truncate text-sm text-muted-foreground">{file ? file.name : t('Keine Datei ausgewählt')}</span>
        </div>
      )
    }
    case 'signature':
      return (
        <SignaturePad
          clearLabel={t('Unterschrift löschen')}
          hint={t('Hier unterschreiben')}
          invalid={Boolean(error)}
          onChange={(value) => setValue(id, value)}
          value={str(data[id])}
        />
      )
    case 'media': {
      const src = safeExternalUrl(field.url)
      if (!src) return null
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt={t(field.label)} className="max-h-64 w-full rounded-lg border border-border object-cover" crossOrigin="anonymous" src={src} />
      )
    }
    default:
      return null
  }
}

function SignaturePad({
  value,
  onChange,
  clearLabel,
  hint,
  invalid,
}: {
  value: string
  onChange: (value: string) => void
  clearLabel: string
  hint: string
  invalid: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)

  function point(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  function start(event: ReactPointerEvent<HTMLCanvasElement>) {
    const context = canvasRef.current?.getContext('2d')
    if (!context) return
    canvasRef.current?.setPointerCapture(event.pointerId)
    drawing.current = true
    const { x, y } = point(event)
    context.lineWidth = 3
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.strokeStyle = '#111827'
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + 0.1, y + 0.1)
    context.stroke()
  }

  function move(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return
    const context = canvasRef.current?.getContext('2d')
    if (!context) return
    const { x, y } = point(event)
    context.lineTo(x, y)
    context.stroke()
  }

  function end() {
    if (!drawing.current || !canvasRef.current) return
    drawing.current = false
    onChange(canvasRef.current.toDataURL('image/png'))
  }

  function clear() {
    const canvas = canvasRef.current
    canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    onChange('')
  }

  return (
    <div>
      <div className={cn('relative overflow-hidden rounded-lg border bg-background', invalid ? 'border-destructive' : 'border-border')}>
        <canvas
          ref={canvasRef}
          className="block h-36 w-full touch-none"
          height={288}
          onPointerCancel={end}
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={end}
          width={800}
        />
        {!value && (
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">
            {hint}
          </span>
        )}
      </div>
      <button
        className="mt-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onClick={clear}
        type="button"
      >
        {clearLabel}
      </button>
    </div>
  )
}
