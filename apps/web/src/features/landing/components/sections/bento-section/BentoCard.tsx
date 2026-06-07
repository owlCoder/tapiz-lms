import type { CSSProperties } from "react";
import type { BentoCardProps } from "./types";

export function BentoCard({ card }: BentoCardProps) {
  return (
    <div className="brutal-card brutal-card-accent group relative flex min-w-0 flex-col overflow-hidden" style={{ "--landing-accent": card.accent } as CSSProperties}>
      <div className="relative flex min-h-60 flex-1 flex-col p-6">
        <div className="absolute right-4 top-4 h-9 w-9 border border-[color:var(--landing-border)] bg-[color:var(--landing-surface-strong)] opacity-70" />
        {card.content}
      </div>
      <div className="border-t border-[color:var(--landing-border)] bg-[color:var(--landing-surface)] p-5 pt-4">
        <div className="mb-1 text-sm font-extrabold text-[color:var(--landing-text)]">{card.title}</div>
        <div className="text-xs leading-relaxed text-[color:var(--landing-muted)]">{card.sub}</div>
      </div>
    </div>
  );
}
