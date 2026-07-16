import { useTranslation } from "react-i18next";
import { EmptyState, Skeleton } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useMyTeam } from "../hooks/useTeams";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";

interface MyTeamPanelProps {
  subjectId: number;
}

export function MyTeamPanel({ subjectId }: MyTeamPanelProps) {
  const { t } = useTranslation("subjects");
  const { data: team, isLoading } = useMyTeam(subjectId);

  if (isLoading) {
    return <Skeleton className="h-28 w-full" />;
  }

  if (!team) {
    return <EmptyState icon={<Icon.Users size={22} />} message={t("teams.student.noTeam")} />;
  }

  return (
    <div className="rounded-lg border border-border-hi bg-ink-300 px-4 py-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-ink-400 text-primary-300">
          <Icon.Users size={17} />
        </div>
        <div>
          <p className="text-sm font-semibold text-txt-1">{team.name}</p>
          <p className="text-xs text-txt-4">{t("teams.card.memberCount", { count: team.members.length })}</p>
        </div>
      </div>
      <div className="space-y-1.5">
        {team.members.map((m) => (
          <div key={m.studentId} className="flex items-center gap-3 rounded-md border border-border-hi bg-ink-400 px-3 py-2">
            <UserInitialsAvatar firstName={m.firstName} lastName={m.lastName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-txt-1">{m.lastName} {m.firstName}</p>
              <p className="text-xs text-txt-4">{m.smer} {m.indexNumber}/{m.enrollmentYear}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
