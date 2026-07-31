import { useTranslation } from "react-i18next";
import { LoadingState } from "@tapizlabs/ui";

interface Props {
  size?: "compact" | "default";
  className?: string;
}

/**
 * App-level wrapper around the DS `LoadingState`.
 *
 * The DS component is i18n-agnostic on purpose, so this is the one place that
 * resolves the wait label. `common` is the default namespace and is always
 * loaded, so this renders correctly without the page declaring `useNamespace`.
 *
 * The old per-area skeletons all delegate here, which keeps the in-flight
 * language identical across every role instead of drifting per feature.
 */
export function PageLoadingState({ size = "default", className }: Props) {
  const { t } = useTranslation("common");
  return <LoadingState message={t("common.preparingData")} size={size} className={className} />;
}
