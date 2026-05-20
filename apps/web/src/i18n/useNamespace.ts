import { useEffect, useReducer } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { ensureNamespace, type Namespace } from './config'

function isReady(lang: string, namespaces: Namespace[]) {
  return namespaces.every(n => i18n.hasResourceBundle(lang, n))
}

/**
 * Lazy-loads namespace(s) for the current language.
 * Triggers a re-render once the bundles are available so t() never returns raw keys.
 */
export function useNamespace(ns: Namespace | Namespace[]) {
  const namespaces = Array.isArray(ns) ? ns : [ns]
  const primaryNs = namespaces[0]
  const lang = i18n.language

  const [, forceUpdate] = useReducer(x => x + 1, 0)

  // Initial load on mount (or if ns changes)
  useEffect(() => {
    if (isReady(lang, namespaces)) return
    let cancelled = false
    Promise.all(namespaces.map(n => ensureNamespace(n))).then(() => {
      if (!cancelled) forceUpdate()
    })
    return () => { cancelled = true }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryNs])

  // Reload namespace for new language on every language switch
  useEffect(() => {
    const handler = () => {
      Promise.all(namespaces.map(n => ensureNamespace(n))).then(() => forceUpdate())
    }
    i18n.on('languageChanged', handler)
    return () => i18n.off('languageChanged', handler)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [primaryNs])

  const result = useTranslation(primaryNs)
  const ready = isReady(lang, namespaces)
  return { ...result, ready }
}
