import type { Team } from "@tapizlabs/sdk/teams";
import { useNamespace } from "../../../i18n/useNamespace";

interface TeamRowProps {
  team: Team;
  selected: boolean;
  onSelect: () => void;
}

/** One team of the list: how many are in it and who. */
export function TeamRow({ team, selected, onSelect }: TeamRowProps) {
  const { t } = useNamespace("subjects");

  return (
    <li className={`border-t border-(--tapiz-card-border) ${selected ? "bg-ink-300" : "hover:bg-(--tapiz-bg-soft)"}`}>
      <button type="button" onClick={onSelect} aria-pressed={selected} className="flex min-h-15 w-full cursor-pointer items-center gap-3 px-4 py-2.5 text-left">
        <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-[10px] font-mono text-sm font-bold ${selected ? "bg-(--tapiz-selected) text-(--tapiz-selected-fg)" : "bg-ink-300 text-txt-1"}`}>
          {team.members.length}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-txt-1">{team.name}</span>
          <span className="block truncate text-xs text-txt-3">
            {team.members.length === 0 ? t("teams.noMembers") : team.members.map((member) => member.lastName).join(", ")}
          </span>
        </span>
      </button>
    </li>
  );
}
