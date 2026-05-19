import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import sr from './locales/sr.json'
import srCyrl from './locales/sr-Cyrl.json'
import en from './locales/en.json'

i18n.use(initReactI18next).init({
  resources: {
    sr:        { translation: sr },
    'sr-Cyrl': { translation: srCyrl },
    en:        { translation: en },
  },
  lng: localStorage.getItem('ev-lang') ?? 'sr',
  fallbackLng: 'sr',
  interpolation: { escapeValue: false },
})

export default i18n
