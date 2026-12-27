import type { ReactNode } from "react";

interface ListDetailProps {
  list: ReactNode;
  /** `null` while there is nothing to show. */
  detail: ReactNode;
  /** The person picked an item: a phone then shows its detail in place of the list. */
  chosen: boolean;
}

const card = "min-h-0 min-w-0 flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)";

/** A list on the left and the selected item on the right, each scrolling in its own box. */
export function ListDetail({ list, detail, chosen }: ListDetailProps) {
  return (
    <div className="grid gap-3 lg:h-[clamp(28rem,calc(100svh-15rem),90rem)] lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div data-help="list" className={`${card} ${chosen ? "hidden lg:flex" : "flex"}`}>{list}</div>
      {detail && <div data-help="detail" className={`${card} ${chosen ? "flex" : "hidden lg:flex"}`}>{detail}</div>}
    </div>
  );
}
