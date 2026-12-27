import type { Team } from "@tapizlabs/sdk/teams";
import { ArrowLeft, Button, Edit, Trash } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { ScoreColumnOption } from "../../scoresheet";
import { TeamMembersPanel } from "./TeamMembersPanel";
import { TeamPointsPanel } from "./TeamPointsPanel";

interface TeamDetailProps {
  team: Team;
  /** The linked score sheet column, if any. */
  column: ScoreColumnOption | null;
  canAdd: boolean;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAdd: () => void;
  onRemove: (studentId: number) => void;
}

/** The chosen team: what it is, who is in it and their points. */
export function TeamDetail({ team, column, canAdd, onBack, onEdit, onDelete, onAdd, onRemove }: TeamDetailProps) {
  const { t } = useNamespace("subjects");
  const facts = [
    t("teams.memberCount", { count: team.members.length }),
    column ? `${column.sheetName}: ${column.name}` : t("teams.noColumnFact"),
  ];

  return (
    <div data-help="team" className="min-w-0 space-y-4">
      <section className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow)">
        <Button size="sm" variant="ghost" className="mb-2 lg:hidden" icon={<ArrowLeft size={15} />} onClick={onBack}>{t("teams.back")}</Button>
        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="wrap-break-word text-lg font-semibold leading-6 text-txt-1">{team.name}</h2>
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {facts.map((fact) => (
                <li key={fact} className="rounded-full bg-(--tapiz-bg-surface-muted) px-2.5 py-1 text-xs font-semibold text-txt-2">{fact}</li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<Edit size={15} />} onClick={onEdit}>{t("teams.edit")}</Button>
            <Button size="sm" variant="ghost" icon={<Trash size={15} />} onClick={onDelete}>{t("teams.delete")}</Button>
          </div>
        </div>
      </section>
      <div className="grid items-start gap-4 2xl:grid-cols-2">
        <TeamMembersPanel team={team} canAdd={canAdd} onAdd={onAdd} onRemove={onRemove} />
        <TeamPointsPanel team={team} onLink={onEdit} />
      </div>
    </div>
  );
}
