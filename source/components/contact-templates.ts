import { createContactField, type ContactField, type ContactOptions } from '@/components/contact-form-model'

export type ContactTemplateId = 'contact' | 'feedback' | 'inquiry' | 'appointment'

export type ContactTemplateTexts = Pick<
  ContactOptions,
  'title' | 'intro' | 'submitLabel' | 'successTitle' | 'successMessage' | 'errorMessage'
>

export type ContactTemplate = {
  id: ContactTemplateId
  name: string
  description: string
  texts: ContactTemplateTexts
  fields: () => ContactField[]
}

const ERROR_MESSAGE = 'Die Nachricht konnte nicht gesendet werden. Bitte versuche es später erneut.'

export const CONTACT_TEMPLATES: readonly ContactTemplate[] = [
  {
    id: 'contact',
    name: 'Kontaktformular',
    description: 'Name, E-Mail und Nachricht – der Klassiker.',
    texts: {
      title: 'Schreib uns',
      intro: 'Wir melden uns schnellstmöglich bei dir.',
      submitLabel: 'Nachricht senden',
      successTitle: 'Vielen Dank!',
      successMessage: 'Deine Nachricht ist bei uns angekommen. Wir melden uns bald bei dir.',
      errorMessage: ERROR_MESSAGE,
    },
    fields: () => [
      createContactField('name', 'f1', { label: 'Name', required: true, half: true }),
      createContactField('email', 'f2', { label: 'E-Mail', required: true, half: true }),
      createContactField('phone', 'f3', { label: 'Telefon (optional)' }),
      createContactField('paragraph', 'f4', {
        label: 'Deine Nachricht',
        required: true,
        placeholder: 'Wie können wir dir helfen?',
      }),
    ],
  },
  {
    id: 'feedback',
    name: 'Feedbackformular',
    description: 'Sternebewertung plus Platz für Lob oder Kritik.',
    texts: {
      title: 'Dein Feedback',
      intro: 'Sag uns, wie wir besser werden können.',
      submitLabel: 'Feedback senden',
      successTitle: 'Danke für dein Feedback!',
      successMessage: 'Wir lesen jede Rückmeldung und nutzen sie, um besser zu werden.',
      errorMessage: ERROR_MESSAGE,
    },
    fields: () => [
      createContactField('rating', 'f1', { label: 'Wie zufrieden bist du?', required: true }),
      createContactField('dropdown', 'f2', {
        label: 'Worum geht es?',
        placeholder: 'Auswählen …',
        options: ['Lob', 'Kritik', 'Idee oder Wunsch', 'Fehler melden'],
      }),
      createContactField('paragraph', 'f3', {
        label: 'Dein Feedback',
        required: true,
        placeholder: 'Was gefällt dir, was können wir besser machen?',
      }),
      createContactField('text', 'f4', { label: 'Name (optional)', half: true }),
      createContactField('email', 'f5', { label: 'E-Mail (optional)', half: true }),
    ],
  },
  {
    id: 'inquiry',
    name: 'Anfrageformular',
    description: 'Anliegen, Wunschtermin und Details für ein Angebot.',
    texts: {
      title: 'Anfrage senden',
      intro: 'Beschreibe kurz dein Anliegen und wir melden uns mit einem passenden Angebot.',
      submitLabel: 'Anfrage senden',
      successTitle: 'Anfrage erhalten!',
      successMessage: 'Danke für deine Anfrage. Wir prüfen alles und melden uns zeitnah bei dir.',
      errorMessage: ERROR_MESSAGE,
    },
    fields: () => [
      createContactField('name', 'f1', { label: 'Name', required: true, half: true }),
      createContactField('email', 'f2', { label: 'E-Mail', required: true, half: true }),
      createContactField('phone', 'f3', { label: 'Telefon (optional)' }),
      createContactField('dropdown', 'f4', {
        label: 'Wobei können wir helfen?',
        required: true,
        placeholder: 'Auswählen …',
        options: ['Angebot', 'Beratung', 'Produktinformationen', 'Sonstiges'],
      }),
      createContactField('date', 'f5', { label: 'Gewünschter Starttermin (optional)' }),
      createContactField('paragraph', 'f6', {
        label: 'Dein Anliegen',
        required: true,
        placeholder: 'Beschreibe kurz, was du brauchst.',
      }),
    ],
  },
  {
    id: 'appointment',
    name: 'Terminanfrage',
    description: 'Wunschdatum und Uhrzeit für Termine oder Rückrufe.',
    texts: {
      title: 'Termin anfragen',
      intro: 'Wähle deinen Wunschtermin. Wir bestätigen ihn persönlich.',
      submitLabel: 'Termin anfragen',
      successTitle: 'Terminwunsch erhalten!',
      successMessage: 'Wir prüfen deinen Wunschtermin und bestätigen ihn so schnell wie möglich.',
      errorMessage: ERROR_MESSAGE,
    },
    fields: () => [
      createContactField('name', 'f1', { label: 'Name', required: true, half: true }),
      createContactField('phone', 'f2', { label: 'Telefon', required: true, half: true }),
      createContactField('email', 'f3', { label: 'E-Mail', required: true }),
      createContactField('date', 'f4', { label: 'Wunschdatum', required: true, half: true }),
      createContactField('time', 'f5', { label: 'Wunschuhrzeit', required: true, half: true }),
      createContactField('radio', 'f6', {
        label: 'Wie sollen wir dich erreichen?',
        options: ['Telefon', 'E-Mail'],
      }),
      createContactField('paragraph', 'f7', { label: 'Anmerkungen (optional)' }),
    ],
  },
]
