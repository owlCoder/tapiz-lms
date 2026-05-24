import { Info } from "../icons";

interface InfoBannerProps {
  text: string;
  variant?: "info" | "warn";
  className?: string;
}

export function InfoBanner({ text, variant = "info", className = "" }: InfoBannerProps) {
  const styles =
    variant === "warn"
      ? "bg-warn/8 border-warn/25 text-warn"
      : "bg-primary-500/10 border-primary-100 text-primary-500";
  return (
    <div className={`flex items-start gap-2 px-3 py-2.5 border text-xs ${styles} ${className}`}>
      <Info size={14} className="shrink-0 mt-0.5" />
      <p style={{ fontFamily: "var(--font-mono)" }}>{text}</p>
    </div>
  );
}
