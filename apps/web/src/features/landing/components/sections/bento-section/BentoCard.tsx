import type { BentoCardProps } from "./types";

export function BentoCard({ card }: BentoCardProps) {
  return (
    <div className="beam-card group relative overflow-hidden flex flex-col transition-colors duration-200 min-w-0 bg-ink-200 hover:bg-ink-300">
      <div className="h-px w-full" style={{ background: `linear-gradient(90deg, transparent, ${card.accent}80, transparent)` }} />
      <div className="relative p-6 flex-1 flex flex-col min-h-60">
        <div className="absolute top-3 right-3 w-4 h-4 opacity-60" style={{ background: card.accent }} />
        {card.content}
      </div>
      <div className="p-5 pt-4 border-t border-border">
        <div className="text-sm font-bold mb-1 text-txt-1">{card.title}.</div>
        <div className="text-xs leading-relaxed text-txt-4">{card.sub}</div>
      </div>
    </div>
  );
}
