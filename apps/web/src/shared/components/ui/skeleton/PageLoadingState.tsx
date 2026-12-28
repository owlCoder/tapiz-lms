import { useContext, useId } from "react";
import { useTranslation } from "react-i18next";
import { PageLoadingScopeContext } from "./PageLoadingScopeContext";
import "./PageLoadingState.css";
import { SkeletonPanel } from "./SkeletonPanel";

interface Props {
  size?: "compact" | "default";
  className?: string;
}

/**
 * The one loading state: a quiet outline of what is coming (a title and cards of rows), so the page
 * does not jump from a logo to its content. The first one on a page draws the page; later ones
 * only their own card.
 *
 * This is also the one place that resolves the wait label, read out by screen readers. `common` is
 * the default namespace and always loaded, so this renders without the page declaring it.
 */
export function PageLoadingState({ size = "default", className }: Props) {
  const { t } = useTranslation("common");
  const message = t("common.preparingData");
  const instanceId = useId();
  const scope = useContext(PageLoadingScopeContext);
  const isPageLoader = scope?.claimBrandedLoader(instanceId) ?? true;

  const compact = size === "compact";

  return (
    <div
      className={`${isPageLoader ? "tapiz-loader" : "tapiz-section-loader"} tapiz-skeleton${className ? ` ${className}` : ""}`}
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      {isPageLoader && !compact ? (
        <>
          <span className="tapiz-skeleton__title" aria-hidden="true">
            <span className="tapiz-bone" />
            <span className="tapiz-bone" />
          </span>
          <span className="tapiz-skeleton__columns" aria-hidden="true">
            <SkeletonPanel rows={5} />
            <SkeletonPanel rows={3} className="tapiz-skeleton__aside" />
          </span>
        </>
      ) : (
        <span aria-hidden="true">
          <SkeletonPanel rows={compact ? 2 : 3} />
        </span>
      )}
    </div>
  );
}
