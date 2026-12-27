import { useState } from "react";
import type { Team } from "@tapizlabs/sdk/teams";
import { EmptyState, Panel, Search, UserPlus, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SearchInput } from "../../../shared/components/shared/SearchInput";
import { matchesQuery } from "../../../utils/search";
import { TeamRow } from "./TeamRow";

interface TeamListPanelProps {
  teams: Team[];
  /** Students of the subject who are in no team. */
  unassignedCount: number;
  selected: number | "unassigned" | null;
  onSelect: (selection: number | "unassigned") => void;
}

export function TeamListPanel({ teams, unassignedCount, selected, onSelect }: TeamListPanelProps) {
  const { t } = useNamespace("subjects");
  const [query, setQuery] = useState("");
  const wanted = query.trim();
  const shown = wanted
    ? teams.filter((team) => matchesQuery(wanted, team.name, ...team.members.flatMap((m) => [`${m.lastName} ${m.firstName}`, `${m.firstName} ${m.lastName}`])))
    : teams;

  return (
    <div data-help="list">
      <Panel title={t("teams.listTitle")} icon={<Users size={17} />} count={teams.length}>
        {teams.length > 7 && (
          <div className="border-t border-(--tapiz-card-border) px-4 py-3">
            <SearchInput value={query} onChange={setQuery} placeholder={t("teams.searchPlaceholder")} />
          </div>
        )}
        {shown.length === 0 ? (
          <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<Search />} title={t("teams.noMatch")} description={t("teams.noMatchHint")} />
        ) : (
          <ul>
            {shown.map((team) => (
              <TeamRow key={team.id} team={team} selected={selected === team.id} onSelect={() => onSelect(team.id)} />
            ))}
          </ul>
        )}
        {unassignedCount > 0 && (
          <button
            type="button"
            onClick={() => onSelect("unassigned")}
            aria-pressed={selected === "unassigned"}
            className={`flex min-h-15 w-full cursor-pointer items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2.5 text-left ${selected === "unassigned" ? "bg-ink-300" : "hover:bg-(--tapiz-bg-soft)"}`}
          >
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-dashed border-border-hi text-txt-3">
              <UserPlus size={16} />
            </span>
            <span className="min-w-0 flex-1 text-sm font-semibold text-txt-1">{t("teams.unassigned.title")}</span>
            <span className="rounded-full bg-(--tapiz-bg-surface-muted) px-2 py-0.5 text-xs font-semibold tabular-nums text-txt-1">{unassignedCount}</span>
          </button>
        )}
      </Panel>
    </div>
  );
}
