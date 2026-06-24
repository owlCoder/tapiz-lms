import { lazy } from "react";
import { ensureNamespace, type Namespace } from "../../i18n/config";

export function lazyWithNs<T extends React.ComponentType<unknown>>(
  importFn: () => Promise<{ default: T }>,
  namespaces: Namespace[]
) {
  return lazy(() =>
    Promise.all([importFn(), ...namespaces.map((ns) => ensureNamespace(ns))]).then(([mod]) => mod)
  );
}
