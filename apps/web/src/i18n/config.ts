import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

type Lang = 'sr' | 'sr-Cyrl' | 'en'

const loaders: Record<Lang, () => Promise<unknown>> = {
  sr:        () => import('./locales/sr.json'),
  'sr-Cyrl': () => import('./locales/sr-Cyrl.json'),
  en:        () => import('./locales/en.json'),
}

const initialLang = (localStorage.getItem('ev-lang') as Lang) ?? 'sr'

async function loadLocale(lang: Lang) {
  if (i18n.hasResourceBundle(lang, 'translation')) return
  const mod = await loaders[lang]()
  i18n.addResourceBundle(lang, 'translation', (mod as { default: unknown }).default ?? mod)
}

i18n.use(initReactI18next).init({
  resources: {},
  lng: initialLang,
  fallbackLng: 'sr',
  interpolation: { escapeValue: false },
})

// Load initial language bundle, then set it so components re-render with translations
loadLocale(initialLang).then(() => {
  i18n.changeLanguage(initialLang)
})

i18n.on('languageChanged', (lang: string) => {
  if (lang in loaders) loadLocale(lang as Lang)
})

export default i18n
