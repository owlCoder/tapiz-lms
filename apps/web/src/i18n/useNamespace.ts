import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import i18n, { ensureNamespace, type Namespace } from './config'

/**
 * Lazy-loads the given namespace(s) for the current language, then returns
 * the standard useTranslation result.  Components should call this instead of
 * useTranslation when they need a namespace other than 'common'.
 *
 * Usage:
 *   const { t } = useNamespace('analytics')
 *   t('page.title')  // looks up analytics.page.title
 */
export function useNamespace(ns: Namespace | Namespace[]) {
  const namespaces = Array.isArray(ns) ? ns : [ns]
  const primaryNs = namespaces[0]

  const [loaded, setLoaded] = useState(() =>
    namespaces.every(n => i18n.hasResourceBundle(i18n.language, n))
  )

  useEffect(() => {
    if (loaded) return
    Promise.all(namespaces.map(n => ensureNamespace(n))).then(() => setLoaded(true))
  // deps: re-run if language changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i18n.language, ...namespaces])

  return useTranslation(primaryNs)
}
