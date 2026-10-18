import type { BaseProps } from "../../types";
import { Info, Lock } from "../icons/index";

interface StructuredInfoBannerProps extends BaseProps {
  title: string;
  description: string;
  text?: never;
  variant?: never;
}

interface InlineInfoBannerProps extends BaseProps {
  text: string;
  variant?: "info" | "warn" | "lock";

  title?: never;
  description?: never;
}

export type InfoBannerProps = StructuredInfoBannerProps | InlineInfoBannerProps;

export function InfoBanner(props: InfoBannerProps) {
  if ("text" in props) {
    const { text, variant = "info", className = "" } = props;
    const styles =
      variant === "warn"
        ? "bg-(--tapiz-warning-soft) border-(--tapiz-warning)/30 text-(--tapiz-warning)"
        : variant === "lock"
          ? "bg-(--tapiz-warning-soft) border-(--tapiz-warning)/30 text-(--tapiz-warning)"
          : "bg-(--tapiz-bg-surface-muted) border-(--tapiz-card-border) text-txt-2";

    // Info stays neutral (secondary text and icon) so it never competes with the page's primary action.
    const iconTone = variant === "info" ? "text-txt-3" : "";
    const icon = variant === "lock"
      ? <Lock size={15} className="shrink-0" />
      : <Info size={15} className={`shrink-0 ${iconTone}`} />;

    return (
      <div className={`app-info-banner flex min-h-14 items-center gap-3 rounded-xl border px-4 py-3 text-sm ${styles} ${className}`}>
        {icon}
        <p className="leading-relaxed">{text}</p>
      </div>
    );
  }

  const { title, description, className = "" } = props;

  return (
    <div
      className={`app-info-banner rounded-xl border border-(--tapiz-card-border) bg-(--tapiz-bg-surface-muted) px-4 py-3.5 ${className}`}
    >
      <p className="mb-1 text-sm font-semibold text-txt-1">
        {title}
      </p>
      <p className="text-[0.8125rem] leading-relaxed text-txt-2">
        {description}
      </p>
    </div>
  );
}
