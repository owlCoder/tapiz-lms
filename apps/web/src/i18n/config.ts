import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { languageSchema, type Lang } from './languageSchema'

export type Namespace =
  | 'common'
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'analytics'
  | 'attendance'
  | 'scoresheet'
  | 'subjects'
  | 'knowledge'
  | 'forms'
  | 'admin'
  | 'settings'
  | 'onboarding'
  | 'notifications'
  | 'calendar'
  | 'misc'
  | 'changelog'
  | 'audit'
  | 'documents'
  | 'slides'
  | 'mail'
  | 'storageAdmin'
  | 'integration'
  | 'transcript'
  | 'flashcards'
  | 'productTour'
  | 'agenda'
  | 'coursePreview'
  | 'courseDesign'
  | 'contentLibrary'

type NsLoaders = Record<Namespace, () => Promise<unknown>>

const loaders: Record<Lang, NsLoaders> = {
  sr: {
    common:        () => import('./locales/sr/common.json'),
    landing:       () => import('./locales/sr/landing.json'),
    auth:          () => import('./locales/sr/auth.json'),
    dashboard:     () => import('./locales/sr/dashboard.json'),
    analytics:     () => import('./locales/sr/analytics.json'),
    attendance:    () => import('./locales/sr/attendance.json'),
    scoresheet:    () => import('./locales/sr/scoresheet.json'),
    subjects:      () => import('./locales/sr/subjects.json'),
    knowledge:     () => import('./locales/sr/knowledge.json'),
    forms:         () => import('./locales/sr/forms.json'),
    admin:         () => import('./locales/sr/admin.json'),
    settings:      () => import('./locales/sr/settings.json'),
    onboarding:    () => import('./locales/sr/onboarding.json'),
    notifications: () => import('./locales/sr/notifications.json'),
    calendar:      () => import('./locales/sr/calendar.json'),
    misc:          () => import('./locales/sr/misc.json'),
    changelog:     () => import('./locales/sr/changelog.json'),
    audit:         () => import('./locales/sr/audit.json'),
    documents:     () => import('./locales/sr/documents.json'),
    slides:        () => import('./locales/sr/slides.json'),
    mail:          () => import('./locales/sr/mail.json'),
    storageAdmin:  () => import('./locales/sr/storageAdmin.json'),
    integration:   () => import('./locales/sr/integration.json'),
    transcript:    () => import('./locales/sr/transcript.json'),
    flashcards:    () => import('./locales/sr/flashcards.json'),
    productTour:   () => import('./locales/sr/productTour.json'),
    agenda:        () => import('./locales/sr/agenda.json'),
    coursePreview: () => import('./locales/sr/coursePreview.json'),
    courseDesign:  () => import('./locales/sr/courseDesign.json'),
    contentLibrary: () => import('./locales/sr/contentLibrary.json'),
  },
  'sr-Cyrl': {
    common:        () => import('./locales/sr-Cyrl/common.json'),
    landing:       () => import('./locales/sr-Cyrl/landing.json'),
    auth:          () => import('./locales/sr-Cyrl/auth.json'),
    dashboard:     () => import('./locales/sr-Cyrl/dashboard.json'),
    analytics:     () => import('./locales/sr-Cyrl/analytics.json'),
    attendance:    () => import('./locales/sr-Cyrl/attendance.json'),
    scoresheet:    () => import('./locales/sr-Cyrl/scoresheet.json'),
    subjects:      () => import('./locales/sr-Cyrl/subjects.json'),
    knowledge:     () => import('./locales/sr-Cyrl/knowledge.json'),
    forms:         () => import('./locales/sr-Cyrl/forms.json'),
    admin:         () => import('./locales/sr-Cyrl/admin.json'),
    settings:      () => import('./locales/sr-Cyrl/settings.json'),
    onboarding:    () => import('./locales/sr-Cyrl/onboarding.json'),
    notifications: () => import('./locales/sr-Cyrl/notifications.json'),
    calendar:      () => import('./locales/sr-Cyrl/calendar.json'),
    misc:          () => import('./locales/sr-Cyrl/misc.json'),
    changelog:     () => import('./locales/sr-Cyrl/changelog.json'),
    audit:         () => import('./locales/sr-Cyrl/audit.json'),
    documents:     () => import('./locales/sr-Cyrl/documents.json'),
    slides:        () => import('./locales/sr-Cyrl/slides.json'),
    mail:          () => import('./locales/sr-Cyrl/mail.json'),
    storageAdmin:  () => import('./locales/sr-Cyrl/storageAdmin.json'),
    integration:   () => import('./locales/sr-Cyrl/integration.json'),
    transcript:    () => import('./locales/sr-Cyrl/transcript.json'),
    flashcards:    () => import('./locales/sr-Cyrl/flashcards.json'),
    productTour:   () => import('./locales/sr-Cyrl/productTour.json'),
    agenda:        () => import('./locales/sr-Cyrl/agenda.json'),
    coursePreview: () => import('./locales/sr-Cyrl/coursePreview.json'),
    courseDesign:  () => import('./locales/sr-Cyrl/courseDesign.json'),
    contentLibrary: () => import('./locales/sr-Cyrl/contentLibrary.json'),
  },
  en: {
    common:        () => import('./locales/en/common.json'),
    landing:       () => import('./locales/en/landing.json'),
    auth:          () => import('./locales/en/auth.json'),
    dashboard:     () => import('./locales/en/dashboard.json'),
    analytics:     () => import('./locales/en/analytics.json'),
    attendance:    () => import('./locales/en/attendance.json'),
    scoresheet:    () => import('./locales/en/scoresheet.json'),
    subjects:      () => import('./locales/en/subjects.json'),
    knowledge:     () => import('./locales/en/knowledge.json'),
    forms:         () => import('./locales/en/forms.json'),
    admin:         () => import('./locales/en/admin.json'),
    settings:      () => import('./locales/en/settings.json'),
    onboarding:    () => import('./locales/en/onboarding.json'),
    notifications: () => import('./locales/en/notifications.json'),
    calendar:      () => import('./locales/en/calendar.json'),
    misc:          () => import('./locales/en/misc.json'),
    changelog:     () => import('./locales/en/changelog.json'),
    audit:         () => import('./locales/en/audit.json'),
    documents:     () => import('./locales/en/documents.json'),
    slides:        () => import('./locales/en/slides.json'),
    mail:          () => import('./locales/en/mail.json'),
    storageAdmin:  () => import('./locales/en/storageAdmin.json'),
    integration:   () => import('./locales/en/integration.json'),
    transcript:    () => import('./locales/en/transcript.json'),
    flashcards:    () => import('./locales/en/flashcards.json'),
    productTour:   () => import('./locales/en/productTour.json'),
    agenda:        () => import('./locales/en/agenda.json'),
    coursePreview: () => import('./locales/en/coursePreview.json'),
    courseDesign:  () => import('./locales/en/courseDesign.json'),
    contentLibrary: () => import('./locales/en/contentLibrary.json'),
  },
  hu: {
    common:        () => import('./locales/hu/common.json'),
    landing:       () => import('./locales/hu/landing.json'),
    auth:          () => import('./locales/hu/auth.json'),
    dashboard:     () => import('./locales/hu/dashboard.json'),
    analytics:     () => import('./locales/hu/analytics.json'),
    attendance:    () => import('./locales/hu/attendance.json'),
    scoresheet:    () => import('./locales/hu/scoresheet.json'),
    subjects:      () => import('./locales/hu/subjects.json'),
    knowledge:     () => import('./locales/hu/knowledge.json'),
    forms:         () => import('./locales/hu/forms.json'),
    admin:         () => import('./locales/hu/admin.json'),
    settings:      () => import('./locales/hu/settings.json'),
    onboarding:    () => import('./locales/hu/onboarding.json'),
    notifications: () => import('./locales/hu/notifications.json'),
    calendar:      () => import('./locales/hu/calendar.json'),
    misc:          () => import('./locales/hu/misc.json'),
    changelog:     () => import('./locales/hu/changelog.json'),
    audit:         () => import('./locales/hu/audit.json'),
    documents:     () => import('./locales/hu/documents.json'),
    slides:        () => import('./locales/hu/slides.json'),
    mail:          () => import('./locales/hu/mail.json'),
    storageAdmin:  () => import('./locales/hu/storageAdmin.json'),
    integration:   () => import('./locales/hu/integration.json'),
    transcript:    () => import('./locales/hu/transcript.json'),
    flashcards:    () => import('./locales/hu/flashcards.json'),
    productTour:   () => import('./locales/hu/productTour.json'),
    agenda:        () => import('./locales/hu/agenda.json'),
    coursePreview: () => import('./locales/hu/coursePreview.json'),
    courseDesign:  () => import('./locales/hu/courseDesign.json'),
    contentLibrary: () => import('./locales/hu/contentLibrary.json'),
  },
  fr: {
    common:        () => import('./locales/fr/common.json'),
    landing:       () => import('./locales/fr/landing.json'),
    auth:          () => import('./locales/fr/auth.json'),
    dashboard:     () => import('./locales/fr/dashboard.json'),
    analytics:     () => import('./locales/fr/analytics.json'),
    attendance:    () => import('./locales/fr/attendance.json'),
    scoresheet:    () => import('./locales/fr/scoresheet.json'),
    subjects:      () => import('./locales/fr/subjects.json'),
    knowledge:     () => import('./locales/fr/knowledge.json'),
    forms:         () => import('./locales/fr/forms.json'),
    admin:         () => import('./locales/fr/admin.json'),
    settings:      () => import('./locales/fr/settings.json'),
    onboarding:    () => import('./locales/fr/onboarding.json'),
    notifications: () => import('./locales/fr/notifications.json'),
    calendar:      () => import('./locales/fr/calendar.json'),
    misc:          () => import('./locales/fr/misc.json'),
    changelog:     () => import('./locales/fr/changelog.json'),
    audit:         () => import('./locales/fr/audit.json'),
    documents:     () => import('./locales/fr/documents.json'),
    slides:        () => import('./locales/fr/slides.json'),
    mail:          () => import('./locales/fr/mail.json'),
    storageAdmin:  () => import('./locales/fr/storageAdmin.json'),
    integration:   () => import('./locales/fr/integration.json'),
    transcript:    () => import('./locales/fr/transcript.json'),
    flashcards:    () => import('./locales/fr/flashcards.json'),
    productTour:   () => import('./locales/fr/productTour.json'),
    agenda:        () => import('./locales/fr/agenda.json'),
    coursePreview: () => import('./locales/fr/coursePreview.json'),
    courseDesign:  () => import('./locales/fr/courseDesign.json'),
    contentLibrary: () => import('./locales/fr/contentLibrary.json'),
  },
}

const initialLang = languageSchema.catch('sr').parse(localStorage.getItem('ev-lang'))

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function mergeWithFallback<T>(fallback: T, current: T): T {
  if (!isPlainObject(fallback) || !isPlainObject(current)) {
    return current ?? fallback
  }

  const merged: Record<string, unknown> = { ...fallback }

  for (const [key, value] of Object.entries(current)) {
    const fallbackValue = merged[key]
    merged[key] = isPlainObject(fallbackValue) && isPlainObject(value)
      ? mergeWithFallback(fallbackValue, value)
      : value
  }

  return merged as T
}

// Remember only namespaces actually requested by a route or a mounted component.
// Reuse in-flight imports when route preloading and react-i18next ask together.
const requestedNamespaces = new Set<Namespace>(['common', 'misc'])
const pendingLoads = new Map<string, Promise<void>>()

function loadNamespace(lang: Lang, ns: Namespace): Promise<void> {
  requestedNamespaces.add(ns)
  if (i18n.hasResourceBundle(lang, ns)) return Promise.resolve()
  const key = `${lang}:${ns}`
  const existing = pendingLoads.get(key)
  if (existing) return existing

  const pending = (async () => {
    if (lang !== 'sr') await loadNamespace('sr', ns)
    const mod = await loaders[lang][ns]()
    const currentBundle = (mod as { default: unknown }).default ?? mod
    const mergedBundle = lang === 'sr'
      ? currentBundle
      : mergeWithFallback(i18n.getResourceBundle('sr', ns), currentBundle)
    i18n.addResourceBundle(lang, ns, mergedBundle, true, true)
  })().finally(() => pendingLoads.delete(key))
  pendingLoads.set(key, pending)
  return pending
}

let languageSwitch = 0

export async function loadAndSwitch(lang: Lang, namespaces: Namespace[] = [...requestedNamespaces]) {
  const request = ++languageSwitch
  await Promise.all(namespaces.map(ns => loadNamespace(lang, ns)))
  if (request === languageSwitch) await i18n.changeLanguage(lang)
}

export async function ensureNamespace(ns: Namespace) {
  await loadNamespace(languageSchema.parse(i18n.language), ns)
}

// A backend also covers nested components that use useTranslation directly.
// Suspense waits for their namespace instead of briefly rendering translation keys.
const initialized = i18n.use({
  type: 'backend' as const,
  async read(language: string, namespace: string) {
    const lang = languageSchema.parse(language)
    if (!Object.prototype.hasOwnProperty.call(loaders.sr, namespace)) throw new Error(`Unknown namespace: ${namespace}`)
    const ns = namespace as Namespace
    await loadNamespace(lang, ns)
    return i18n.getResourceBundle(lang, ns)
  },
}).use(initReactI18next).init({
  lng: initialLang,
  fallbackLng: 'sr',
  // Some keys are empty on purpose (a heading line unused in a language); i18next 27
  // would otherwise treat them as missing and print the key.
  returnEmptyString: true,
  supportedLngs: ['sr', 'sr-Cyrl', 'en', 'hu', 'fr'],
  load: 'currentOnly',
  defaultNS: 'common',
  fallbackNS: 'common',
  // Offline/error screens must also work before another route has requested their copy.
  ns: ['common', 'misc'],
  interpolation: { escapeValue: false },
  react: { useSuspense: true },
})

// Bootstrap loads shared/offline copy; each route requests its own namespaces.
export const i18nReady = initialized

export default i18n
