import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { EmptyState, History, Input } from "@tapizlabs/ui";
import { scoreSheetService } from "@tapizlabs/sdk/score-sheets";
import { useNamespace } from "../../../../i18n/useNamespace";
import { formatDateTime } from "./formatDateTime";

/** The point log of one sheet, searchable by student or column. */
export function ScoreChangeList({ sheetId }: { sheetId: number }) {
  const { t } = useNamespace("scoresheet");
  const [search, setSearch] = useState("");
  const { data, isPending, isError } = useQuery({
    queryKey: ["score-changes", sheetId],
    queryFn: () => scoreSheetService.changes(sheetId).then((response) => response.data),
    // Grades change while the panel is closed; a cached log would read as if nothing happened.
    staleTime: 0,
  });

  const visible = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase();
    if (!needle) return data ?? [];
    return (data ?? []).filter((change) =>
      [change.studentName, change.indexNumber, change.columnName].some((value) => value?.toLocaleLowerCase().includes(needle)));
  }, [data, search]);

  if (isPending) return <p className="py-6 text-center text-sm text-txt-3">{t("history.changes.loading")}</p>;
  if (isError) return <p className="py-6 text-center text-sm text-warn">{t("history.changes.loadError")}</p>;
  if (data.length === 0) {
    return <EmptyState icon={<History size={20} />} title={t("history.changes.empty")} description={t("history.changes.emptyHint")} />;
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={t("history.changes.search")}
        aria-label={t("history.changes.search")}
      />
      {visible.length === 0 ? <p className="py-4 text-center text-sm text-txt-3">{t("history.changes.noMatch")}</p> : null}
      <ul className="flex list-none flex-col gap-2 p-0">
        {visible.map((change) => (
          <li key={change.id} className="rounded-lg border border-border/60 bg-ink-100 px-3.5 py-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold leading-snug text-txt-1">
                  {change.studentName ?? change.indexNumber ?? t("history.changes.unknownStudent")}
                </div>
                <div className="text-xs text-txt-3">{change.columnName}</div>
              </div>
              <div className="shrink-0 text-sm tabular-nums text-txt-1">
                <span className="text-txt-4 line-through">{change.oldValue || "–"}</span>
                <span className="px-1.5 text-txt-4" aria-hidden="true">→</span>
                <span className="font-bold">{change.newValue || "–"}</span>
              </div>
            </div>
            <div className="mt-1.5 text-2xs text-txt-4">
              {formatDateTime(change.changedAt)} · {t(`history.changes.source.${change.source}`)}
              {change.changedByName ? ` · ${change.changedByName}` : ""}
            </div>
          </li>
        ))}
      </ul>
      {data.length >= 200 ? <p className="text-center text-xs text-txt-4">{t("history.changes.limit")}</p> : null}
    </div>
  );
}
