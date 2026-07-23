import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { Team } from "@tapizlabs/sdk/teams";
import { Button, InfoBanner, Input } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { UserInitialsAvatar } from "../../../shared/components/layout/avatar/UserInitialsAvatar";
import { useTeamGrading } from "../hooks/useTeamGrading";
import { TeamMemberChip } from "./TeamMemberChip";
import { LIST_ROW_CLASSNAME } from "../../../shared/components/ui/listRowStyles";

interface TeamCardProps {
  subjectId: number;
  team: Team;
  /** Whether there are unassigned students available to add to this team. */
  hasUnassigned: boolean;
  onRename: (name: string) => void;
  onDelete: () => void;
  onOpenAddMembers: () => void;
  onRemoveMember: (studentId: number) => void;
}

export function TeamCard({
  subjectId, team, hasUnassigned, onRename, onDelete, onOpenAddMembers, onRemoveMember,
}: TeamCardProps) {
  const { t } = useTranslation("subjects");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(team.name);
  const [showGrading, setShowGrading] = useState(false);
  const grading = useTeamGrading(subjectId, team.scoreColumnId);

  const commitRename = () => {
    setEditingName(false);
    const trimmed = name.trim();
    if (trimmed && trimmed !== team.name) onRename(trimmed);
    else setName(team.name);
  };

  const membersMissingRows = team.members.filter((m) => !grading.rowByStudentId.has(m.studentId));

  return (
    <div className={`${LIST_ROW_CLASSNAME} min-h-56 space-y-4`}>
      <Icon.Users aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rotate-12 text-primary-300 opacity-[0.045]" />
      <div className="relative flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8 text-primary-300">
          <Icon.Users size={19} />
        </div>
        <div className="min-w-0 flex-1">
          {editingName ? (
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") { setName(team.name); setEditingName(false); } }}
              className="w-full text-sm font-semibold"
              maxLength={100}
            />
          ) : (
            <button type="button" className="group flex items-center gap-1.5" onClick={() => setEditingName(true)}>
              <span className="truncate text-base font-semibold text-txt-1">{team.name}</span>
              <Icon.Edit size={12} className="text-txt-4 opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          )}
          <p className="text-xs text-txt-4">{t("teams.card.memberCount", { count: team.members.length })}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {team.scoreColumnId != null && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Icon.ClipboardCheck size={13} />}
              onClick={() => setShowGrading((v) => !v)}
            >
              {t("teams.grading.openGrading")}
            </Button>
          )}
          {hasUnassigned && (
            <Button
              variant="secondary"
              size="sm"
              icon={<Icon.UserPlus size={14} />}
              title={t("teams.card.addMember")}
              onClick={onOpenAddMembers}
            />
          )}
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon.Trash size={13} />}
            title={t("teams.card.delete")}
            onClick={onDelete}
          />
        </div>
      </div>

      {team.members.length === 0 && <p className="text-xs text-txt-4">{t("teams.card.noMembers")}</p>}

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          showGrading && team.scoreColumnId != null ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
        }`}
      >
        <div className="overflow-hidden">
          <div className="relative flex flex-wrap gap-2 border-t border-border/50 pt-4">
            {team.members.map((m) => (
              <TeamMemberChip key={m.studentId} member={m} onRemove={() => onRemoveMember(m.studentId)} />
            ))}
          </div>
        </div>
      </div>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          showGrading && team.scoreColumnId != null ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="space-y-2 pb-0.5">
            <InfoBanner text={t("teams.grading.info")} />
            <div className="space-y-1">
              {team.members.map((m) => (
                <div key={m.studentId} className="flex items-center justify-between gap-2 rounded-lg border border-border-hi bg-ink-400 py-1 pl-1.5 pr-2.5">
                  <span className="flex min-w-0 items-center gap-2">
                    <UserInitialsAvatar firstName={m.firstName} lastName={m.lastName} size="sm" />
                    <span className="truncate text-xs text-txt-2">{m.lastName} {m.firstName}</span>
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {grading.setGrade.isPending && grading.setGrade.variables?.studentId === m.studentId ? (
                      <Icon.RefreshCw size={12} className="animate-spin text-txt-4" />
                    ) : grading.setGrade.isSuccess && grading.setGrade.variables?.studentId === m.studentId ? (
                      <Icon.Check size={12} className="text-good" />
                    ) : null}
                    <input
                      type="number"
                      defaultValue={grading.rowByStudentId.get(m.studentId)?.value ?? ""}
                      disabled={!grading.rowByStudentId.has(m.studentId) || grading.setGrade.isPending}
                      onBlur={(e) => {
                        grading.setGrade.mutate(
                          { studentId: m.studentId, value: e.target.value },
                          { onError: (err) => showToast(resolveApiError(err, t("teams.grading.saveError")), false) },
                        );
                      }}
                      className="w-14 border border-border-hi bg-ink-300 px-2 py-1 text-center text-xs text-txt-1 outline-none focus:border-primary-300"
                    />
                  </div>
                </div>
              ))}
            </div>

            {membersMissingRows.length > 0 && (
              <div className="space-y-1.5 rounded-md border border-dashed border-border-hi bg-ink-400/40 p-2">
                <p className="text-xs text-txt-4">
                  {t("teams.grading.prepareRowsHint", { sheet: grading.sheetName ?? "" })}
                </p>
                <Button
                  variant="secondary"
                  size="xs"
                  icon={<Icon.Plus size={12} />}
                  loading={grading.prepareRows.isPending}
                  onClick={() =>
                    grading.prepareRows.mutate(undefined, {
                      onError: (err) => showToast(resolveApiError(err, t("teams.grading.prepareRowsError")), false),
                    })
                  }
                >
                  {t("teams.grading.prepareRows")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
