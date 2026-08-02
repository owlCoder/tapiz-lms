import { useEffect, useReducer } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { ensureNamespace, type Namespace } from './config'

const NAMESPACE_SEPARATOR = '\u0000'

function namespacesFromKey(key: string) {
  return key.split(NAMESPACE_SEPARATOR) as Namespace[]
}

function isReady(lang: string, namespaces: Namespace[]) {
  return namespaces.every(n => i18n.hasResourceBundle(lang, n))
}

/**
 * Lazy-loads namespace(s) for the current language.
 * Triggers a re-render once the bundles are available so t() never returns raw keys.
 */
export function useNamespace(ns: Namespace | Namespace[]) {
  const namespaces = Array.isArray(ns) ? ns : [ns]
  const namespaceKey = namespaces.join(NAMESPACE_SEPARATOR)
  const primaryNs = namespaces[0]
  const lang = i18n.language

  const [, forceUpdate] = useReducer(x => x + 1, 0)

  // Initial load on mount (or if ns changes)
  useEffect(() => {
    const requestedNamespaces = namespacesFromKey(namespaceKey)
    if (isReady(i18n.language, requestedNamespaces)) return
    let cancelled = false
    Promise.all(requestedNamespaces.map(n => ensureNamespace(n))).then(() => {
      if (!cancelled) forceUpdate()
    })
    return () => { cancelled = true }
  }, [namespaceKey])

  // Reload namespace for new language on every language switch
  useEffect(() => {
    const requestedNamespaces = namespacesFromKey(namespaceKey)
    const handler = () => {
      Promise.all(requestedNamespaces.map(n => ensureNamespace(n))).then(() => forceUpdate())
    }
    i18n.on('languageChanged', handler)
    return () => i18n.off('languageChanged', handler)
  }, [namespaceKey])

  const result = useTranslation(primaryNs)
  const ready = isReady(lang, namespaces)
  return { ...result, ready }
}
