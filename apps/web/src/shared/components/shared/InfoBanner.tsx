import { Info, LockIcon } from "../icons";

interface InfoBannerProps {
  text: string;
  variant?: "info" | "warn" | "lock";
  className?: string;
}

export function InfoBanner({ text, variant = "info", className = "" }: InfoBannerProps) {
  const styles =
    variant === "warn"
      ? "bg-warn/8 border-warn/25 text-warn"
      : variant === "lock"
      ? "bg-yellow-300/10 border-yellow-500/40 text-yellow-600"
      : "bg-primary-500/10 border-primary-100 text-primary-500";

  const icon = variant === "lock"
    ? <LockIcon size={14} className="shrink-0 mt-0.5" />
    : <Info size={14} className="shrink-0 mt-0.5" />;

  return (
    <div className={`flex items-start gap-2 px-3 py-2.5 border text-xs ${styles} ${className}`}>
      {icon}
      <p style={{ fontFamily: "var(--font-mono)" }}>{text}</p>
    </div>
  );
}
