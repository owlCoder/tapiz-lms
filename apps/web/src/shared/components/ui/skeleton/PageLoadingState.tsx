import { useContext, useId } from "react";
import { useTranslation } from "react-i18next";
import { PageLoadingScopeContext } from "./PageLoadingScopeContext";
import "./PageLoadingState.css";

interface Props {
  size?: "compact" | "default";
  className?: string;
}

/**
 * App-level branded loading state, same language as the boot splash in index.html:
 * the LMS mark tracing itself stroke by stroke in ink, a serif caption and a hairline
 * progress bar.
 *
 * This is the one place that resolves the wait label. `common` is the default
 * namespace and is always
 * loaded, so this renders correctly without the page declaring `useNamespace`.
 *
 * The old per-area skeletons all delegate here, which keeps the in-flight
 * language identical across every role instead of drifting per feature.
 */
export function PageLoadingState({ size = "default", className }: Props) {
  const { t } = useTranslation("common");
  const message = t("common.preparingData");
  const instanceId = useId();
  const scope = useContext(PageLoadingScopeContext);
  const isBrandedLoader = scope?.claimBrandedLoader(instanceId) ?? true;

  if (!isBrandedLoader) {
    return (
      <div
        className={`tapiz-section-loader tapiz-section-loader--${size}${className ? ` ${className}` : ""}`}
        role="status"
        aria-live="polite"
        aria-label={message}
      >
        <span className="tapiz-section-loader__line tapiz-section-loader__line--wide" />
        <span className="tapiz-section-loader__line" />
        <span className="tapiz-section-loader__tiles">
          <span />
          <span />
          <span />
        </span>
      </div>
    );
  }

  return (
    <div
      className={`tapiz-loader tapiz-loader--${size}${className ? ` ${className}` : ""}`}
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <svg className="tapiz-loader__mark" viewBox="0 0 48 48" aria-hidden="true">
        <path pathLength={100} d="M18 8V34H36" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path pathLength={100} d="M30 14L40 24" fill="none" stroke="currentColor" strokeOpacity=".55" strokeWidth="7" strokeLinecap="round" />
      </svg>
      <span className="tapiz-loader__label" aria-hidden="true">{message}</span>
      <span className="tapiz-loader__progress" aria-hidden="true">
        <span />
      </span>
    </div>
  );
}
