import { useState, type ReactNode } from "react";
import { EmptyState, Users } from "@tapizlabs/ui";
import { PageLoadingState } from "../skeleton/PageLoadingState";
import { DirectoryDetail } from "./DirectoryDetail";
import { DirectoryTable } from "./DirectoryTable";
import type { DirectoryPerson } from "./directory.types";

interface DirectoryProps {
  columns: string[];
  people: DirectoryPerson[];
  loading: boolean;
  /** Search and filters, across the top of the list. */
  toolbar: ReactNode;
  /** Pages of a long list. */
  footer?: ReactNode;
  empty: { title: string; description?: string };
}

const CARD = "min-h-0 min-w-0 flex-col overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)";

/**
 * Accounts as a table with the chosen one beside it, so reading the list and acting on a person
 * happen on one screen. A phone shows one of the two at a time.
 */
export function Directory({ columns, people, loading, toolbar, footer, empty }: DirectoryProps) {
  const [chosenId, setChosenId] = useState<number | null>(null);
  // With nobody chosen, or the chosen one filtered away, a wide screen shows the first.
  const chosen = people.find((person) => person.id === chosenId);
  const shown = chosen ?? people[0];

  return (
    <div className="grid gap-3 lg:h-[clamp(28rem,calc(100svh-11.5rem),90rem)] lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div data-help="table" className={`${CARD} ${chosen ? "hidden lg:flex" : "flex"}`}>
        <div data-help="search" className="flex shrink-0 flex-wrap items-center gap-2 border-b border-(--tapiz-card-border) p-3">{toolbar}</div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {loading ? <PageLoadingState size="compact" /> : people.length === 0
            ? <EmptyState surface={false} icon={<Users />} title={empty.title} description={empty.description} />
            : <DirectoryTable columns={columns} people={people} selectedId={shown?.id ?? null} onSelect={setChosenId} />}
        </div>
        {footer ? <div className="shrink-0 border-t border-(--tapiz-card-border) px-3 py-2">{footer}</div> : null}
      </div>
      {shown ? (
        <div data-help="detail" className={`${CARD} ${chosen ? "flex" : "hidden lg:flex"}`}>
          <DirectoryDetail person={shown} onBack={() => setChosenId(null)} />
        </div>
      ) : null}
    </div>
  );
}
