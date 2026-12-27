import type { Team } from "@tapizlabs/sdk/teams";
import { Avatar, Button, EmptyState, Panel, UserPlus, Users, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { fullName, indexLabel } from "../../../utils/studentNames";

interface TeamMembersPanelProps {
  team: Team;
  /** There are students without a team who could join. */
  canAdd: boolean;
  onAdd: () => void;
  onRemove: (studentId: number) => void;
}

export function TeamMembersPanel({ team, canAdd, onAdd, onRemove }: TeamMembersPanelProps) {
  const { t } = useNamespace("subjects");

  return (
    <Panel
      title={t("teams.members.title")}
      icon={<Users size={17} />}
      count={team.members.length}
      action={canAdd ? <Button size="sm" variant="secondary" icon={<UserPlus size={15} />} onClick={onAdd}>{t("teams.members.add")}</Button> : undefined}
    >
      {team.members.length === 0 ? (
        <EmptyState
          surface={false}
          size="compact"
          className="border-t border-(--tapiz-card-border)"
          icon={<Users />}
          title={t("teams.members.emptyTitle")}
          description={t(canAdd ? "teams.members.emptyHint" : "teams.members.emptyFullHint")}
          action={canAdd ? <Button size="sm" variant="primary" icon={<UserPlus size={15} />} onClick={onAdd}>{t("teams.members.add")}</Button> : undefined}
        />
      ) : (
        <ul>
          {team.members.map((member) => (
            <li key={member.studentId} className="flex min-h-14 items-center gap-3 border-t border-(--tapiz-card-border) py-2 pl-4 pr-2">
              <Avatar name={fullName(member)} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-txt-1">{fullName(member)}</span>
                <span className="block font-mono text-xs text-txt-3">{indexLabel(member)}</span>
              </span>
              <Button size="sm" variant="ghost" iconOnly icon={<X size={15} />} title={t("teams.members.remove")} aria-label={`${t("teams.members.remove")}: ${fullName(member)}`} onClick={() => onRemove(member.studentId)} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
