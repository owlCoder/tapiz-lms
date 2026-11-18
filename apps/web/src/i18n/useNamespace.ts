import { useTranslation } from 'react-i18next'
import type { Namespace } from './config'

/** Load every namespace used by this subtree before rendering translated content. */
export function useNamespace(ns: Namespace | Namespace[]) {
  const result = useTranslation(Array.isArray(ns) ? ns : [ns])
  return { ...result }
}
