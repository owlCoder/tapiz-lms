import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import i18n, { loadAndSwitch } from '../i18n/config'

export type Language = 'sr' | 'sr-Cyrl' | 'en' | 'hu' | 'fr';

interface LanguageContextValue {
  language: Language
  setLanguage: (lang: Language) => void
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(
    () => (localStorage.getItem('ev-lang') as Language) ?? 'sr'
  )
  const [ready, setReady] = useState(false)

  useEffect(() => {
    // config.ts fired loadAndSwitch(initialLang, ['common']); wait for changeLanguage to fire
    const onLangChanged = () => setReady(true)
    if (i18n.isInitialized && i18n.hasResourceBundle(language, 'common')) {
      setReady(true)
    } else {
      i18n.on('languageChanged', onLangChanged)
    }
    return () => { i18n.off('languageChanged', onLangChanged) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function setLanguage(lang: Language) {
    localStorage.setItem('ev-lang', lang)
    await loadAndSwitch(lang, ['common'])
    setLanguageState(lang)
  }

  if (!ready) return null

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider')
  return ctx
}
