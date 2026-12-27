import { useState } from "react";
import { Button, EmptyState, Panel, Repeat, Search, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ListSearchInput } from "../../../../shared/components/ui/ListSearchInput";
import { matchesQuery } from "../../../../utils/search";
import type { StudentShare } from "./figures";

/** Every student with their share, weakest first; the order can be turned around. */
export function StudentRanking({ students, sessions }: { students: StudentShare[]; sessions: number }) {
  const { t } = useNamespace("analytics");
  const [search, setSearch] = useState("");
  const [bestFirst, setBestFirst] = useState(false);
  const found = search.trim() ? students.filter((student) => matchesQuery(search.trim(), student.name, student.index)) : students;
  const shown = bestFirst ? [...found].reverse() : found;

  return (
    <Panel
      title={t("table.title")}
      icon={<Users size={16} />}
      count={found.length}
      action={<Button variant="ghost" size="sm" icon={<Repeat size={14} />} onClick={() => setBestFirst((value) => !value)}>{t(bestFirst ? "board.bestFirst" : "board.weakestFirst")}</Button>}
    >
      <div className="border-t border-(--tapiz-card-border) px-4 py-2.5">
        <ListSearchInput value={search} onChange={setSearch} placeholder={t("table.searchPlaceholder")} />
      </div>
      {shown.length === 0 ? (
        <div className="border-t border-(--tapiz-card-border)">
          <EmptyState size="compact" surface={false} icon={<Search size={20} />} title={t("table.noResults")} />
        </div>
      ) : (
        <ol className="max-h-96 min-h-0 flex-1 overflow-y-auto lg:max-h-none lg:basis-0">
          {shown.map((student) => (
            <li key={student.key} className="border-t border-(--tapiz-card-border) px-4 py-2">
              <div className="flex items-baseline gap-3">
                <p className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{student.name}</p>
                <p className={`shrink-0 font-mono text-sm font-bold tabular-nums ${student.over ? "text-signal-400" : "text-txt-1"}`}>{student.percent}%</p>
              </div>
              <div className="flex items-center gap-3">
                <p className="w-28 shrink-0 truncate text-2xs text-txt-3">{student.index}</p>
                <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-(--tapiz-bg-surface-muted)">
                  <div className={`h-full rounded-full ${student.over ? "bg-signal-400" : "bg-(--tapiz-accent)"}`} style={{ width: `${student.percent}%` }} />
                </div>
                <p className="shrink-0 font-mono text-2xs tabular-nums text-txt-4">{student.attended}/{sessions}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
