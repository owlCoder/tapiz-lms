import { useTranslation } from "react-i18next";
import { EmptyState } from "@tapizlabs/ui";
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
    return <EmptyState glyph="people" icon={<Icon.Users size={22} />} message={t("teams.student.noTeam")} />;
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-border/60 bg-ink-200/90 shadow-sm">
      <div className="flex items-center gap-3 border-b border-border/50 bg-ink-300/35 px-4 py-4 sm:px-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
          <Icon.Users size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-txt-1">{team.name}</p>
          <p className="text-xs text-txt-4">{t("teams.card.memberCount", { count: team.members.length })}</p>
        </div>
        <span className="rounded-full border border-primary-300/15 bg-primary-300/8 px-2.5 py-1 text-xs font-semibold text-primary-300">{team.members.length}</span>
      </div>
      <div className="grid gap-2 p-3 sm:grid-cols-2 sm:p-4">
        {team.members.map((m) => (
          <div key={m.studentId} className="flex items-center gap-3 rounded-xl border border-border/60 bg-ink-100/70 px-3 py-2.5 [contain-intrinsic-size:auto_52px] [content-visibility:auto]">
            <UserInitialsAvatar firstName={m.firstName} lastName={m.lastName} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-txt-1">{m.lastName} {m.firstName}</p>
              <p className="text-xs text-txt-4">{m.smer} {m.indexNumber}/{m.enrollmentYear}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
