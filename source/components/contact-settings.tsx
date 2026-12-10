'use client'

import { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardList,
  LayoutTemplate,
  Mail,
  Palette,
  Plus,
  Star,
  Trash2,
  Type,
  ListPlus,
} from 'lucide-react'

import {
  CONTACT_ACCENT_SWATCHES,
  CONTACT_BUBBLE_PHRASE_COUNT,
  CONTACT_BUBBLE_PHRASE_MAX_LENGTH,
  CONTACT_FIELD_TYPES,
  CONTACT_MAX_FIELDS,
  createContactField,
  nextContactFieldId,
  type ContactField,
  type ContactFieldType,
  type ContactOptions,
  type ContactPosition,
  type ContactShape,
} from '@/components/contact-form-model'
import { CONTACT_TEMPLATES, type ContactTemplate, type ContactTemplateId } from '@/components/contact-templates'
import { FormSelect } from '@/components/form-select'
import { useLanguage } from '@/components/language-provider'
import { cn } from '@/lib/utils'

type ContactSettingsProps = {
  options: ContactOptions
  onChange: (options: ContactOptions) => void
  hideEndpoint?: boolean
}

type Tab = 'fields' | 'texts' | 'design' | 'templates'

const INPUT_CLASS =
  'min-h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

const SHAPES: { id: ContactShape; label: string; className: string }[] = [
  { id: 'circle', label: 'Rund', className: 'rounded-full' },
  { id: 'rounded', label: 'Abgerundet', className: 'rounded-xl' },
  { id: 'square', label: 'Eckig', className: 'rounded-none' },
]

const POSITIONS: { id: ContactPosition; label: string }[] = [
  { id: 'bottom-left', label: 'Unten links' },
  { id: 'bottom-right', label: 'Unten rechts' },
]

const TEMPLATE_ICONS: Record<ContactTemplateId, typeof Mail> = {
  contact: Mail,
  feedback: Star,
  inquiry: ClipboardList,
  appointment: CalendarClock,
}

export function ContactSettings({ options, onChange, hideEndpoint = false }: ContactSettingsProps) {
  const { t } = useLanguage()
  const [tab, setTab] = useState<Tab>('fields')
  const [templateId, setTemplateId] = useState<ContactTemplateId | null>(
    () => CONTACT_TEMPLATES.find((template) => template.texts.title === options.title)?.id ?? null,
  )
  const [expandedId, setExpandedId] = useState<string | null>(options.fields[0]?.id ?? null)
  const [newType, setNewType] = useState<ContactFieldType>('text')

  const tabs: { id: Tab; label: string; icon: typeof Type }[] = [
    { id: 'fields', label: t('Felder'), icon: ListPlus },
    { id: 'texts', label: t('Texte'), icon: Type },
    { id: 'design', label: t('Design'), icon: Palette },
    { id: 'templates', label: t('Vorlagen'), icon: LayoutTemplate },
  ]

  function patch(partial: Partial<ContactOptions>) {
    onChange({ ...options, ...partial })
  }

  function applyTemplate(template: ContactTemplate) {
    const fields = template.fields()
    patch({ ...template.texts, fields })
    setTemplateId(template.id)
    setExpandedId(fields[0]?.id ?? null)
  }

  function updateField(id: string, partial: Partial<ContactField>) {
    patch({ fields: options.fields.map((field) => (field.id === id ? { ...field, ...partial } : field)) })
  }

  function moveField(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= options.fields.length) return
    const fields = [...options.fields]
    ;[fields[index], fields[target]] = [fields[target], fields[index]]
    patch({ fields })
  }

  function removeField(id: string) {
    patch({ fields: options.fields.filter((field) => field.id !== id) })
    if (expandedId === id) setExpandedId(null)
  }

  function addField() {
    if (options.fields.length >= CONTACT_MAX_FIELDS) return
    const id = nextContactFieldId(options.fields)
    patch({ fields: [...options.fields, createContactField(newType, id)] })
    setExpandedId(id)
  }

  return (
    <section
      aria-labelledby="contact-settings-heading"
      className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-sm font-semibold text-primary">{t('KONTAKTFORMULAR')}</p>
          <h2 id="contact-settings-heading" className="mt-1 text-lg font-semibold tracking-tight">
            {t('Kontaktformular-Widget')}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {hideEndpoint
              ? t('Ein schwebender Button öffnet dein Formular. WordPress sendet Anfragen an die Empfängeradresse in den Plugin-Einstellungen.')
              : t('Ein schwebender Button öffnet dein Formular. Nachrichten gehen per PHP-Skript an deine E-Mail-Adresse.')}
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
          {t('Live')}
        </span>
      </div>

      <div
        aria-label={t('Widget-Einstellungen')}
        className="mt-6 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1.5"
        role="group"
      >
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            aria-pressed={tab === id}
            className={cn(
              'flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-11 sm:flex-row sm:gap-2 sm:px-2',
              tab === id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
            key={id}
            onClick={() => setTab(id)}
            type="button"
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="mt-5">
        {tab === 'templates' && (
          <div>
            <h3 className="text-sm font-semibold" id="contact-templates-heading">
              {t('Fertige Vorlagen')}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {t('Wähle eine Vorlage: Felder und Texte werden ersetzt. Design, Datenschutz und Captcha bleiben unverändert.')}
            </p>
            <ul aria-labelledby="contact-templates-heading" className="mt-3 flex flex-col gap-2">
              {CONTACT_TEMPLATES.map((template) => {
                const Icon = TEMPLATE_ICONS[template.id]
                const selected = templateId === template.id
                return (
                  <li key={template.id}>
                    <button
                      aria-pressed={selected}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        selected
                          ? 'border-primary bg-primary/5'
                          : 'border-border bg-background hover:border-primary/40 hover:bg-muted',
                      )}
                      onClick={() => applyTemplate(template)}
                      type="button"
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-lg',
                          selected ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground',
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">{t(template.name)}</span>
                        <span className="mt-0.5 block text-pretty text-sm leading-relaxed text-muted-foreground">
                          {t(template.description)}
                        </span>
                      </span>
                      {selected && (
                        <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                          <Check aria-hidden="true" className="size-3" />
                          <span className="sr-only">{t('Ausgewählt')}</span>
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {tab === 'fields' && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{t('Formularfelder')}</h3>
              <span className="text-sm text-muted-foreground">
                {options.fields.length} / {CONTACT_MAX_FIELDS}
              </span>
            </div>

            <ul className="mt-3 flex flex-col gap-2">
              {options.fields.map((field, index) => {
                const expanded = expandedId === field.id
                const typeLabel = CONTACT_FIELD_TYPES.find((item) => item.type === field.type)?.label ?? field.type
                return (
                  <li className="rounded-xl border border-border bg-background" key={field.id}>
                    <div className="flex items-center gap-1 p-1.5">
                      <button
                        aria-expanded={expanded}
                        className="flex min-h-10 min-w-0 flex-1 items-center gap-2 rounded-lg px-2 text-start hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        onClick={() => setExpandedId(expanded ? null : field.id)}
                        type="button"
                      >
                        <ChevronDown
                          aria-hidden="true"
                          className={cn('size-4 shrink-0 text-muted-foreground transition-transform', expanded && 'rotate-180')}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{t(field.label) || t(typeLabel)}</span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {t(typeLabel)}
                            {field.required ? ` · ${t('Pflicht')}` : ''}
                          </span>
                        </span>
                      </button>
                      <button
                        aria-label={t('Nach oben')}
                        className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                        disabled={index === 0}
                        onClick={() => moveField(index, -1)}
                        type="button"
                      >
                        <ArrowUp aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        aria-label={t('Nach unten')}
                        className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
                        disabled={index === options.fields.length - 1}
                        onClick={() => moveField(index, 1)}
                        type="button"
                      >
                        <ArrowDown aria-hidden="true" className="size-4" />
                      </button>
                      <button
                        aria-label={t('Feld entfernen')}
                        className="flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-destructive"
                        onClick={() => removeField(field.id)}
                        type="button"
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </button>
                    </div>

                    {expanded && <FieldEditor field={field} onChange={(partial) => updateField(field.id, partial)} />}
                  </li>
                )
              })}
            </ul>

            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="contact-new-field-type">
                {t('Feldtyp')}
              </label>
              <FormSelect
                className="flex-1"
                id="contact-new-field-type"
                onChange={(next) => setNewType(next as ContactFieldType)}
                options={CONTACT_FIELD_TYPES.map((item) => ({ value: item.type, label: t(item.label) }))}
                value={newType}
              />
              <button
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-50"
                disabled={options.fields.length >= CONTACT_MAX_FIELDS}
                onClick={addField}
                type="button"
              >
                <Plus aria-hidden="true" className="size-4" />
                {t('Feld hinzufügen')}
              </button>
            </div>
          </div>
        )}

        {tab === 'texts' && (
          <div className="flex flex-col gap-4">
            <TextInput label={t('Titel')} onChange={(title) => patch({ title })} value={options.title} />
            <TextInput label={t('Einleitung')} onChange={(intro) => patch({ intro })} value={options.intro} />
            <TextInput
              label={t('Beschriftung des Senden-Buttons')}
              onChange={(submitLabel) => patch({ submitLabel })}
              value={options.submitLabel}
            />
            <TextInput
              label={t('Titel der Erfolgsmeldung')}
              onChange={(successTitle) => patch({ successTitle })}
              value={options.successTitle}
            />
            <TextInput
              label={t('Erfolgsmeldung')}
              onChange={(successMessage) => patch({ successMessage })}
              value={options.successMessage}
            />
            <TextInput
              label={t('Fehlermeldung')}
              onChange={(errorMessage) => patch({ errorMessage })}
              value={options.errorMessage}
            />

            <div className="rounded-xl border border-border bg-background p-3">
              <label className="flex items-center gap-3 text-sm font-medium">
                <input
                  checked={options.consentEnabled}
                  className="size-4 accent-primary"
                  onChange={(event) => patch({ consentEnabled: event.target.checked })}
                  type="checkbox"
                />
                {t('Datenschutz-Einwilligung verlangen')}
              </label>
              {options.consentEnabled && (
                <div className="mt-3 flex flex-col gap-3">
                  <TextInput
                    label={t('Text der Einwilligung')}
                    onChange={(consentText) => patch({ consentText })}
                    value={options.consentText}
                  />
                  <TextInput
                    label={t('Link zur Datenschutzerklärung')}
                    onChange={(privacyUrl) => patch({ privacyUrl })}
                    placeholder="https://example.com/datenschutz"
                    type="url"
                    value={options.privacyUrl}
                  />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-background p-3">
              <label className="flex items-center gap-3 text-sm font-medium">
                <input
                  checked={options.captcha}
                  className="size-4 accent-primary"
                  onChange={(event) => patch({ captcha: event.target.checked })}
                  type="checkbox"
                />
                {t('Captcha (Rechenaufgabe) anzeigen')}
              </label>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {hideEndpoint
                  ? t('Besucher lösen eine kleine Rechenaufgabe. WordPress prüft sie auf deinem Server – ohne Cookies und ohne externe Dienste.')
                  : t('Besucher lösen eine kleine Rechenaufgabe. Das PHP-Skript prüft sie auf deinem Server – ohne Cookies und ohne externe Dienste. Lade das Skript nach einer Änderung neu herunter.')}
              </p>
            </div>

            {!hideEndpoint && (
              <div>
                <TextInput
                  label={t('Eigene Adresse der process_mail.php (optional)')}
                  onChange={(endpoint) => patch({ endpoint })}
                  placeholder="process_mail.php"
                  type="text"
                  value={options.endpoint}
                />
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {t('Leer lassen: Das Formular sendet automatisch an die process_mail.php im selben Ordner wie deine Seite. Nur ausfüllen, wenn die Datei woanders liegt.')}
                </p>
              </div>
            )}
          </div>
        )}

        {tab === 'design' && (
          <div className="flex flex-col gap-5">
            <div>
              <h3 className="text-sm font-semibold">{t('Akzentfarbe für Button und Formular')}</h3>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {CONTACT_ACCENT_SWATCHES.map((color) => (
                  <button
                    aria-label={color}
                    aria-pressed={options.accent === color}
                    className={cn(
                      'size-9 rounded-full border-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      options.accent === color ? 'border-foreground' : 'border-transparent',
                    )}
                    key={color}
                    onClick={() => patch({ accent: color })}
                    style={{ backgroundColor: color }}
                    type="button"
                  />
                ))}
                <label className="ms-1 flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="sr-only">{t('Eigene Farbe')}</span>
                  <input
                    className="size-9 cursor-pointer rounded-lg border border-border bg-background p-1"
                    onChange={(event) => patch({ accent: event.target.value })}
                    type="color"
                    value={options.accent}
                  />
                </label>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold">{t('Form des Buttons')}</h3>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {SHAPES.map((shape) => (
                  <button
                    aria-pressed={options.shape === shape.id}
                    className={cn(
                      'flex min-h-16 flex-col items-center justify-center gap-2 rounded-xl border p-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      options.shape === shape.id ? 'border-primary/50 bg-primary/5' : 'border-border hover:bg-muted',
                    )}
                    key={shape.id}
                    onClick={() => patch({ shape: shape.id })}
                    type="button"
                  >
                    <span
                      aria-hidden="true"
                      className={cn('size-6', shape.className)}
                      style={{ backgroundColor: options.accent }}
                    />
                    {t(shape.label)}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-3">
              <label className="flex items-center gap-3 text-sm font-medium">
                <input
                  checked={options.bubble}
                  className="size-4 accent-primary"
                  onChange={(event) => patch({ bubble: event.target.checked })}
                  type="checkbox"
                />
                {t('Sprechblase neben dem Button anzeigen')}
              </label>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t('Wechselnde Hinweise wie „Schreib uns!“ laden Besucher ein, das Formular zu öffnen.')}
              </p>
              {options.bubble && (
                <div className="mt-3 flex flex-col gap-3">
                  {Array.from({ length: CONTACT_BUBBLE_PHRASE_COUNT }, (_, index) => (
                    <TextInput
                      key={index}
                      label={`${t('Hinweis')} ${index + 1}`}
                      maxLength={CONTACT_BUBBLE_PHRASE_MAX_LENGTH}
                      onChange={(value) => {
                        const phrases = Array.from(
                          { length: CONTACT_BUBBLE_PHRASE_COUNT },
                          (_, slot) => options.bubblePhrases[slot] ?? '',
                        )
                        phrases[index] = value
                        patch({ bubblePhrases: phrases })
                      }}
                      value={options.bubblePhrases[index] ?? ''}
                    />
                  ))}
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {t('Leere Felder werden übersprungen. Sind alle leer, erscheinen die Standardtexte.')}
                  </p>
                </div>
              )}
            </div>

            <PositionPicker
              label={t('Position auf dem Desktop')}
              onChange={(desktop) => patch({ position: { ...options.position, desktop } })}
              value={options.position.desktop}
            />
            <PositionPicker
              label={t('Position auf dem Smartphone')}
              onChange={(mobile) => patch({ position: { ...options.position, mobile } })}
              value={options.position.mobile}
            />
          </div>
        )}
      </div>
    </section>
  )
}

function TextInput({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
  type?: 'text' | 'url'
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        className={cn(INPUT_CLASS, 'mt-1.5 font-normal')}
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        type={type}
        value={value}
      />
    </label>
  )
}

function PositionPicker({
  label,
  value,
  onChange,
}: {
  label: string
  value: ContactPosition
  onChange: (value: ContactPosition) => void
}) {
  const { t } = useLanguage()
  return (
    <div>
      <h3 className="text-sm font-semibold">{label}</h3>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {POSITIONS.map((position) => (
          <button
            aria-pressed={value === position.id}
            className={cn(
              'min-h-10 rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              value === position.id ? 'border-primary/50 bg-primary/5' : 'border-border hover:bg-muted',
            )}
            key={position.id}
            onClick={() => onChange(position.id)}
            type="button"
          >
            {t(position.label)}
          </button>
        ))}
      </div>
    </div>
  )
}

const OPTION_TYPES: ContactFieldType[] = ['checkboxes', 'radio', 'dropdown', 'matrix']
const NO_PLACEHOLDER: ContactFieldType[] = [
  'checkboxes', 'radio', 'matrix', 'rating', 'section', 'page', 'signature', 'media', 'file', 'name', 'address',
]

function FieldEditor({
  field,
  onChange,
}: {
  field: ContactField
  onChange: (partial: Partial<ContactField>) => void
}) {
  const { t } = useLanguage()
  const hasOptions = OPTION_TYPES.includes(field.type)
  const isLayoutOnly = field.type === 'section' || field.type === 'page'
  const canPlaceholder = !NO_PLACEHOLDER.includes(field.type)

  return (
    <div className="flex flex-col gap-3 border-t border-border p-3">
      <TextInput
        label={field.type === 'page' ? t('Titel des Schritts') : t('Beschriftung')}
        onChange={(label) => onChange({ label })}
        value={field.label}
      />
      {canPlaceholder && (
        <TextInput label={t('Platzhalter')} onChange={(placeholder) => onChange({ placeholder })} value={field.placeholder} />
      )}
      {field.type !== 'page' && (
        <TextInput label={t('Hilfetext')} onChange={(help) => onChange({ help })} value={field.help} />
      )}
      {field.type === 'media' && (
        <TextInput
          label={t('Bild- oder Video-Adresse')}
          onChange={(url) => onChange({ url })}
          placeholder="https://example.com/bild.jpg"
          type="url"
          value={field.url}
        />
      )}
      {hasOptions && (
        <label className="block text-sm font-medium">
          {field.type === 'matrix' ? t('Spalten (eine pro Zeile)') : t('Optionen (eine pro Zeile)')}
          <textarea
            className={cn(INPUT_CLASS, 'mt-1.5 min-h-24 py-2 font-normal')}
            onChange={(event) => onChange({ options: event.target.value.split('\n') })}
            value={field.options.join('\n')}
          />
        </label>
      )}
      {field.type === 'matrix' && (
        <label className="block text-sm font-medium">
          {t('Zeilen (eine pro Zeile)')}
          <textarea
            className={cn(INPUT_CLASS, 'mt-1.5 min-h-24 py-2 font-normal')}
            onChange={(event) => onChange({ rows: event.target.value.split('\n') })}
            value={field.rows.join('\n')}
          />
        </label>
      )}
      {!isLayoutOnly && field.type !== 'media' && (
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              checked={field.required}
              className="size-4 accent-primary"
              onChange={(event) => onChange({ required: event.target.checked })}
              type="checkbox"
            />
            {t('Pflichtfeld')}
          </label>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              checked={field.half}
              className="size-4 accent-primary"
              onChange={(event) => onChange({ half: event.target.checked })}
              type="checkbox"
            />
            {t('Halbe Breite')}
          </label>
        </div>
      )}
    </div>
  )
}
