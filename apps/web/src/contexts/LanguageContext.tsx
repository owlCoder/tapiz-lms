import { createContext, useContext, useState, ReactNode } from 'react'
import i18n from '../i18n/config'

export type Language = 'sr' | 'sr-Cyrl' | 'en'

interface LanguageContextValue {
  language: Language
  setLanguage: (lang: Language) => void
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(
    () => (localStorage.getItem('ev-lang') as Language) ?? 'sr'
  )

  function setLanguage(lang: Language) {
    localStorage.setItem('ev-lang', lang)
    setLanguageState(lang)
    i18n.changeLanguage(lang)
  }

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
