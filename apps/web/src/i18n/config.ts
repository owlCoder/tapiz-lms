import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

export type Lang = 'sr' | 'sr-Cyrl' | 'en'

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
  },
}

const initialLang = (localStorage.getItem('ev-lang') as Lang) ?? 'sr'

async function loadNamespace(lang: Lang, ns: Namespace) {
  if (i18n.hasResourceBundle(lang, ns)) return
  const mod = await loaders[lang][ns]()
  i18n.addResourceBundle(lang, ns, (mod as { default: unknown }).default ?? mod)
}

export async function loadAndSwitch(lang: Lang, namespaces: Namespace[] = ['common']) {
  await Promise.all(namespaces.map(ns => loadNamespace(lang, ns)))
  await i18n.changeLanguage(lang)
}

export async function ensureNamespace(ns: Namespace) {
  const lang = i18n.language as Lang
  await loadNamespace(lang, ns)
  // Also preload fallback lang so keys never show as raw IDs
  if (lang !== 'sr') await loadNamespace('sr', ns)
}

i18n.use(initReactI18next).init({
  resources: {},
  lng: initialLang,
  fallbackLng: 'sr',
  defaultNS: 'common',
  fallbackNS: 'common',
  ns: ['common'],
  interpolation: { escapeValue: false },
  react: { useSuspense: false },
})

// Load common namespace before announcing the language — no flash
loadAndSwitch(initialLang, ['common'])

export default i18n
