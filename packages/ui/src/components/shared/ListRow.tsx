import type { ReactNode } from "react";
import type { BaseProps } from "../../types";

export interface ListRowProps extends BaseProps {
  /** Date tile, icon tile or avatar. */
  lead?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  /** A button or a status chip. */
  end?: ReactNode;
}

/** One line of a list: who or when on the left, what to do on the right. */
export function ListRow({ lead, title, detail, end, className = "" }: ListRowProps) {
  return (
    <li className={`flex min-h-15 items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2.5 ${className}`}>
      {lead}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-txt-1">{title}</p>
        {detail && <p className="truncate text-xs text-txt-3">{detail}</p>}
      </div>
      {end}
    </li>
  );
}
