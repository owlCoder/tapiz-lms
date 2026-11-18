import { useState, useEffect, ReactNode } from 'react'
import i18n, { loadAndSwitch } from '../i18n/config'
import { LanguageContext, type Language } from './languageContextValue'
import { languageSchema } from '../i18n/languageSchema'

const HTML_LANG: Record<Language, string> = {
  sr: 'sr-Latn',
  'sr-Cyrl': 'sr-Cyrl',
  en: 'en',
  fr: 'fr',
  hu: 'hu',
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(
    () => languageSchema.catch('sr').parse(localStorage.getItem('ev-lang'))
  )
  const [ready, setReady] = useState(
    () => i18n.isInitialized && i18n.hasResourceBundle(language, 'common')
  )

  useEffect(() => {
    // Bootstrap loads the shared namespace before the application is mounted.
    const onLangChanged = () => setReady(true)
    if (ready) return
    i18n.on('languageChanged', onLangChanged)
    return () => { i18n.off('languageChanged', onLangChanged) }
  }, [ready])

  useEffect(() => {
    document.documentElement.lang = HTML_LANG[language]
  }, [language])

  async function setLanguage(lang: Language) {
    await loadAndSwitch(lang)
    if (i18n.language !== lang) return
    localStorage.setItem('ev-lang', lang)
    setLanguageState(lang)
  }

  if (!ready) return null

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}
