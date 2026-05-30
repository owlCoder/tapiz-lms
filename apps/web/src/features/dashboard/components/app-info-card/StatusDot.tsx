import type { StatusDotProps } from "./types";

export function StatusDot({ dot, animate, status }: StatusDotProps) {
  return (
    <span className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${dot}${animate && status === "operational" ? " animate-pulse" : ""}`} />
  );
}
