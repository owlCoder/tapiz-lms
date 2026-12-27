import { Link } from "react-router-dom";

export interface CountTile {
  key: string;
  count: number;
  label: string;
  to: string;
}

const TILE = "flex min-w-0 flex-col gap-0.5 rounded-xl border px-3 py-2.5";
const PLAIN = `${TILE} border-(--tapiz-card-border) bg-(--tapiz-bg-soft) hover:border-txt-1`;
const INK = `${TILE} border-transparent bg-(--tapiz-selected) text-(--tapiz-selected-fg)`;

/** What waits, as counts that open the matching page. The first one is on ink while it is not zero. */
export function CountTiles({ tiles }: { tiles: CountTile[] }) {
  return (
    <div className="grid grid-cols-3 gap-2 border-t border-(--tapiz-card-border) p-3">
      {tiles.map((tile, index) => {
        const ink = index === 0 && tile.count > 0;
        return (
          <Link key={tile.key} to={tile.to} className={ink ? INK : PLAIN}>
            <span className={`text-2xl font-bold leading-8 tabular-nums ${ink ? "text-(--tapiz-accent-light) dark:text-(--tapiz-selected-fg)" : ""}`}>{tile.count}</span>
            <span className="text-xs leading-tight hyphens-auto break-words">{tile.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
