import { useContext, useId } from "react";
import { useTranslation } from "react-i18next";
import { EcosystemLogoMark } from "../EcosystemLogoMark";
import { PageLoadingScopeContext } from "./PageLoadingScopeContext";
import "./PageLoadingState.css";

interface Props {
  size?: "compact" | "default";
  className?: string;
}

/**
 * App-level branded loading state, same language as the boot splash in index.html:
 * an ink disc with the LMS mark and an orbiting arc, a dash caption and a hairline
 * progress bar whose moving segment uses the skin accent.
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
      <span className="tapiz-loader__mark" aria-hidden="true">
        <EcosystemLogoMark variant="lms" tone="mono" size={size === "compact" ? 18 : 24} />
      </span>
      <span className="tapiz-loader__label" aria-hidden="true">{message}</span>
      <span className="tapiz-loader__progress" aria-hidden="true">
        <span />
      </span>
    </div>
  );
}
