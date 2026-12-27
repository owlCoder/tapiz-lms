import type { Team } from "@tapizlabs/sdk/teams";
import { Button, EmptyState, InfoBanner, Link2, Panel, Plus, Trophy, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { SkeletonRows } from "../../../shared/components/ui/skeleton/SkeletonLoaderRows";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { useTeamGrading } from "../hooks/useTeamGrading";
import { TeamPointsRow } from "./TeamPointsRow";

interface TeamPointsPanelProps {
  team: Team;
  /** Opens the team's settings, where a column is linked. */
  onLink: () => void;
}

/** Points of the team's members in the linked column of a score sheet. */
export function TeamPointsPanel({ team, onLink }: TeamPointsPanelProps) {
  const { t } = useNamespace("subjects");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const { column, loading, rowByStudentId, prepareRows, setGrade } = useTeamGrading(team.subjectId, team.scoreColumnId);
  const missing = team.members.some((member) => !rowByStudentId.has(member.studentId));

  const save = async (studentId: number, value: string) => {
    try {
      await setGrade.mutateAsync({ studentId, value });
      return true;
    } catch (error) {
      showToast(resolveApiError(error, t("teams.points.saveError")), false);
      return false;
    }
  };

  const empty = (icon: React.ReactNode, key: string, action?: React.ReactNode) => (
    <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={icon} title={t(`teams.points.${key}`)} description={t(`teams.points.${key}Hint`)} action={action} />
  );

  return (
    <Panel title={column ? column.name : t("teams.points.title")} icon={<Trophy size={17} />}>
      {loading ? (
        <div className="border-t border-(--tapiz-card-border) p-4"><SkeletonRows /></div>
      ) : !column ? (
        empty(<Link2 />, "noColumn", <Button size="sm" variant="primary" icon={<Link2 size={15} />} onClick={onLink}>{t("teams.points.link")}</Button>)
      ) : team.members.length === 0 ? (
        empty(<Users />, "noMembers")
      ) : (
        <>
          {missing && (
            <div className="space-y-2 border-t border-(--tapiz-card-border) px-4 py-3">
              <InfoBanner text={t("teams.points.missingRows", { sheet: column.sheetName })} />
              <Button
                size="sm"
                variant="secondary"
                icon={<Plus size={15} />}
                loading={prepareRows.isPending}
                onClick={() => prepareRows.mutate(undefined, { onError: (error) => showToast(resolveApiError(error, t("teams.points.prepareError")), false) })}
              >
                {t("teams.points.prepare")}
              </Button>
            </div>
          )}
          <ul>
            {team.members.map((member) => (
              <TeamPointsRow
                key={member.studentId}
                member={member}
                value={rowByStudentId.get(member.studentId)?.value}
                maxPoints={column.maxPoints}
                onSave={(value) => save(member.studentId, value)}
              />
            ))}
          </ul>
          <p className="border-t border-(--tapiz-card-border) px-4 py-2.5 text-xs text-txt-3">{t("teams.points.autosave")}</p>
        </>
      )}
    </Panel>
  );
}
