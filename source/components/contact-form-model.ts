export const CONTACT_FIELD_TYPES = [
  { type: 'text', label: 'Einzeiliger Text' },
  { type: 'number', label: 'Zahl' },
  { type: 'paragraph', label: 'Absatztext' },
  { type: 'checkboxes', label: 'Kontrollkästchen' },
  { type: 'radio', label: 'Einfachauswahl' },
  { type: 'dropdown', label: 'Dropdown' },
  { type: 'name', label: 'Name' },
  { type: 'date', label: 'Datum' },
  { type: 'time', label: 'Uhrzeit' },
  { type: 'phone', label: 'Telefon' },
  { type: 'address', label: 'Adresse' },
  { type: 'rating', label: 'Bewertung' },
  { type: 'price', label: 'Preis' },
  { type: 'email', label: 'E-Mail' },
  { type: 'matrix', label: 'Matrix' },
  { type: 'file', label: 'Datei-Upload' },
  { type: 'section', label: 'Abschnittstrenner' },
  { type: 'page', label: 'Seitenumbruch' },
  { type: 'signature', label: 'Unterschrift' },
  { type: 'media', label: 'Medien' },
] as const

export type ContactFieldType = (typeof CONTACT_FIELD_TYPES)[number]['type']
export type ContactPosition = 'bottom-left' | 'bottom-right'
export type ContactShape = 'circle' | 'rounded' | 'square'

export type ContactField = {
  id: string
  type: ContactFieldType
  label: string
  required: boolean
  placeholder: string
  help: string
  options: string[]
  rows: string[]
  half: boolean
  url: string
}

export type ContactOptions = {
  fields: ContactField[]
  title: string
  intro: string
  submitLabel: string
  successTitle: string
  successMessage: string
  errorMessage: string
  consentEnabled: boolean
  consentText: string
  privacyUrl: string
  captcha: boolean
  accent: string
  shape: ContactShape
  bubble: boolean
  bubblePhrases: string[]
  endpoint: string
  position: { desktop: ContactPosition; mobile: ContactPosition }
}

export const CONTACT_MAX_FIELDS = 40
export const CONTACT_MAX_UPLOAD_MB = 5
export const CONTACT_ACCENT_SWATCHES = ['#2563eb', '#0f766e', '#be123c', '#c2410c', '#4f46e5', '#18181b']

const FIELD_TYPE_IDS: ReadonlySet<string> = new Set(CONTACT_FIELD_TYPES.map((item) => item.type))

export function createContactField(
  type: ContactFieldType,
  id: string,
  overrides: Partial<ContactField> = {},
): ContactField {
  const label = CONTACT_FIELD_TYPES.find((item) => item.type === type)?.label ?? ''
  const hasOptions = type === 'checkboxes' || type === 'radio' || type === 'dropdown'
  return {
    id,
    type,
    label: type === 'page' ? 'Schritt 2' : label,
    required: false,
    placeholder: '',
    help: '',
    options: hasOptions ? ['Option 1', 'Option 2', 'Option 3'] : type === 'matrix' ? ['Schlecht', 'Okay', 'Gut'] : [],
    rows: type === 'matrix' ? ['Zeile 1', 'Zeile 2'] : [],
    half: false,
    url: '',
    ...overrides,
  }
}

export function nextContactFieldId(fields: ContactField[]) {
  let highest = 0
  for (const field of fields) {
    const match = /^f(\d+)$/.exec(field.id)
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return `f${highest + 1}`
}

export const CONTACT_BUBBLE_PHRASE_COUNT = 3
export const CONTACT_BUBBLE_PHRASE_MAX_LENGTH = 60
export const DEFAULT_BUBBLE_PHRASES = ['Schreib uns!', 'Fragen? Wir helfen gern.', 'Wir sind für dich da.']

export const DEFAULT_CONTACT_OPTIONS: ContactOptions = {
  fields: [
    createContactField('name', 'f1', { label: 'Name', required: true, half: true }),
    createContactField('email', 'f2', { label: 'E-Mail', required: true, half: true }),
    createContactField('phone', 'f3', { label: 'Telefon (optional)' }),
    createContactField('paragraph', 'f4', {
      label: 'Deine Nachricht',
      required: true,
      placeholder: 'Wie können wir dir helfen?',
    }),
  ],
  title: 'Schreib uns',
  intro: 'Wir melden uns schnellstmöglich bei dir.',
  submitLabel: 'Nachricht senden',
  successTitle: 'Vielen Dank!',
  successMessage: 'Deine Nachricht ist bei uns angekommen. Wir melden uns bald bei dir.',
  errorMessage: 'Die Nachricht konnte nicht gesendet werden. Bitte versuche es später erneut.',
  consentEnabled: true,
  consentText: 'Ich stimme zu, dass meine Angaben zur Bearbeitung meiner Anfrage gespeichert und verarbeitet werden.',
  privacyUrl: '',
  captcha: true,
  accent: '#2563eb',
  shape: 'circle',
  bubble: true,
  bubblePhrases: DEFAULT_BUBBLE_PHRASES,
  endpoint: '',
  position: { desktop: 'bottom-right', mobile: 'bottom-right' },
}

function text(value: unknown, max: number, fallback = '') {
  return typeof value === 'string' ? value.slice(0, max) : fallback
}

function textList(value: unknown, maxItems: number, maxLength: number) {
  if (!Array.isArray(value)) return []
  return value
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxLength))
}

function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
}

function parseField(raw: unknown): ContactField | null {
  if (typeof raw !== 'object' || raw === null) return null
  const item = raw as Record<string, unknown>
  const type = typeof item.t === 'string' && FIELD_TYPE_IDS.has(item.t) ? (item.t as ContactFieldType) : null
  const id = typeof item.i === 'string' && /^f\d{1,3}$/.test(item.i) ? item.i : null
  if (!type || !id) return null

  return {
    id,
    type,
    label: text(item.l, 160),
    required: item.r === 1,
    placeholder: text(item.p, 160),
    help: text(item.h, 300),
    options: textList(item.o, 30, 120),
    rows: textList(item.m, 20, 120),
    half: item.w === 1,
    url: text(item.u, 500),
  }
}

export function serializeContactOptions(options: ContactOptions) {
  return JSON.stringify({
    f: options.fields.map((field) => {
      const compact: Record<string, unknown> = { i: field.id, t: field.type, l: field.label }
      if (field.required) compact.r = 1
      if (field.placeholder) compact.p = field.placeholder
      if (field.help) compact.h = field.help
      if (field.options.length > 0) compact.o = field.options
      if (field.rows.length > 0) compact.m = field.rows
      if (field.half) compact.w = 1
      if (field.url) compact.u = field.url
      return compact
    }),
    ti: options.title,
    in: options.intro,
    sb: options.submitLabel,
    st: options.successTitle,
    sm: options.successMessage,
    em: options.errorMessage,
    ce: options.consentEnabled ? 1 : 0,
    ct: options.consentText,
    pu: options.privacyUrl,
    ca: options.captcha ? 1 : 0,
    ac: options.accent,
    sh: options.shape,
    bb: options.bubble ? 1 : 0,
    bp: options.bubblePhrases.slice(0, CONTACT_BUBBLE_PHRASE_COUNT),
    ep: normalizeContactEndpoint(options.endpoint),
  })
}

export function normalizeContactEndpoint(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  if (trimmed.startsWith('//')) return `https:${trimmed}`
  return `https://${trimmed.replace(/^\/+/, '')}`
}

export function parseContactOptions(
  value: string | null,
  position: ContactOptions['position'] = DEFAULT_CONTACT_OPTIONS.position,
): ContactOptions {
  const fallback = { ...DEFAULT_CONTACT_OPTIONS, position }
  if (!value) return fallback

  try {
    const parsed: unknown = JSON.parse(value.slice(0, 40000))
    if (typeof parsed !== 'object' || parsed === null) return fallback
    const data = parsed as Record<string, unknown>
    const fields = Array.isArray(data.f)
      ? data.f
          .slice(0, CONTACT_MAX_FIELDS)
          .map(parseField)
          .filter((field): field is ContactField => field !== null)
      : []
    const shape: ContactShape = data.sh === 'rounded' || data.sh === 'square' ? data.sh : 'circle'

    return {
      fields,
      title: text(data.ti, 120),
      intro: text(data.in, 300),
      submitLabel: text(data.sb, 60, DEFAULT_CONTACT_OPTIONS.submitLabel) || DEFAULT_CONTACT_OPTIONS.submitLabel,
      successTitle: text(data.st, 120),
      successMessage: text(data.sm, 400),
      errorMessage: text(data.em, 300),
      consentEnabled: data.ce === 1,
      consentText: text(data.ct, 400),
      privacyUrl: text(data.pu, 500),
      captcha: data.ca === 1,
      accent: isHexColor(data.ac) ? data.ac : DEFAULT_CONTACT_OPTIONS.accent,
      shape,
      bubble: data.bb !== 0,
      bubblePhrases: Array.isArray(data.bp)
        ? textList(data.bp, CONTACT_BUBBLE_PHRASE_COUNT, CONTACT_BUBBLE_PHRASE_MAX_LENGTH)
        : DEFAULT_BUBBLE_PHRASES,
      endpoint: normalizeContactEndpoint(text(data.ep, 500)),
      position,
    }
  } catch {
    return fallback
  }
}

export function contactPositionParam(value: string | null, fallback: ContactPosition): ContactPosition {
  return value === 'bottom-left' || value === 'bottom-right' ? value : fallback
}

export function isReadableOnAccent(hex: string) {
  const channel = (start: number) => parseInt(hex.slice(start, start + 2), 16)
  const luminance = (0.299 * channel(1) + 0.587 * channel(3) + 0.114 * channel(5)) / 255
  return luminance > 0.62 ? '#111827' : '#ffffff'
}
