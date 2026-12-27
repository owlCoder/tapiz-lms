import { useTranslation } from "react-i18next";
import { EmptyState, Panel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useMyTeam } from "../hooks/useTeams";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";

interface MyTeamPanelProps {
  subjectId: number;
}

export function MyTeamPanel({ subjectId }: MyTeamPanelProps) {
  const { t } = useTranslation("subjects");
  const { data: team, isLoading } = useMyTeam(subjectId);

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (!team) {
    return <EmptyState icon={<Icon.Users />} title={t("teams.student.noTeam")} description={t("teams.student.noTeamHint")} />;
  }

  return (
    <Panel title={team.name} icon={<Icon.Users size={16} />} count={team.members.length}>
      <ul>
        {team.members.map((m) => (
          <li key={m.studentId} className="flex items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-2.5">
            <UserInitialsAvatar firstName={m.firstName} lastName={m.lastName} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-txt-1">{m.lastName} {m.firstName}</span>
              <span className="block text-xs text-txt-3">{m.smer} {m.indexNumber}/{m.enrollmentYear}</span>
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
