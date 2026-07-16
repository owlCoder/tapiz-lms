import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Team } from "@tapizlabs/sdk/teams";
import type { StudentSubject } from "../../../shared/models/StudentSubject";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface TeamCardProps {
  team: Team;
  /** Enrolled students of the subject — used for the add-member picker. */
  enrolledStudents: StudentSubject[];
  /** Student ids already assigned to any team of the subject. */
  assignedStudentIds: Set<number>;
  onRename: (name: string) => void;
  onDelete: () => void;
  onAddMember: (studentId: number) => void;
  onRemoveMember: (studentId: number) => void;
}

export function TeamCard({
  team, enrolledStudents, assignedStudentIds, onRename, onDelete, onAddMember, onRemoveMember,
}: TeamCardProps) {
  const { t } = useTranslation("subjects");
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(team.name);
  const [pickerValue, setPickerValue] = useState("");

  const unassigned = useMemo(
    () => enrolledStudents.filter((e) => !assignedStudentIds.has(e.student.id)),
    [enrolledStudents, assignedStudentIds],
  );

  const commitRename = () => {
    setEditingName(false);
    const trimmed = name.trim();
    if (trimmed && trimmed !== team.name) onRename(trimmed);
    else setName(team.name);
  };

  return (
    <div className="rounded-lg border border-border-hi bg-ink-300 px-4 py-4 space-y-3">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-ink-400 text-primary-300">
          <Icon.Users size={17} />
        </div>
        <div className="min-w-0 flex-1">
          {editingName ? (
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => { if (e.key === "Enter") commitRename(); if (e.key === "Escape") { setName(team.name); setEditingName(false); } }}
              className="w-full border border-border-hi bg-ink-400 px-2 py-1 text-sm font-semibold text-txt-1 outline-none focus:border-primary-300"
              maxLength={100}
            />
          ) : (
            <button type="button" className="group flex items-center gap-1.5" onClick={() => setEditingName(true)}>
              <span className="truncate text-sm font-semibold text-txt-1">{team.name}</span>
              <Icon.Edit size={12} className="text-txt-4 opacity-0 transition-opacity group-hover:opacity-100" />
            </button>
          )}
          <p className="text-xs text-txt-4">{t("teams.card.memberCount", { count: team.members.length })}</p>
        </div>
        <Button variant="secondary" size="sm" icon={<Icon.Trash size={13} />} onClick={onDelete}>
          {t("teams.card.delete")}
        </Button>
      </div>

      <div className="space-y-1">
        {team.members.length === 0 && <p className="text-xs text-txt-4">{t("teams.card.noMembers")}</p>}
        {team.members.map((m) => (
          <div key={m.studentId} className="flex items-center justify-between gap-2 text-xs">
            <span className="text-txt-2">{m.lastName} {m.firstName}</span>
            <span className="flex items-center gap-2 text-txt-4">
              {m.smer} {m.indexNumber}/{m.enrollmentYear}
              <button
                type="button"
                className="text-txt-4 hover:text-signal-300"
                title={t("teams.card.removeMember")}
                onClick={() => onRemoveMember(m.studentId)}
              >
                <Icon.X size={13} />
              </button>
            </span>
          </div>
        ))}
      </div>

      {unassigned.length > 0 && (
        <div className="flex items-center gap-2 border-t border-border pt-2">
          <select
            value={pickerValue}
            onChange={(e) => setPickerValue(e.target.value)}
            className="flex-1 border border-border-hi bg-ink-400 px-2 py-1.5 text-xs text-txt-1 outline-none focus:border-primary-300"
          >
            <option value="">{t("teams.card.addMemberPlaceholder")}</option>
            {unassigned.map((e) => (
              <option key={e.student.id} value={e.student.id}>
                {e.student.lastName} {e.student.firstName} ({e.student.smer} {e.student.indexNumber}/{e.student.enrollmentYear})
              </option>
            ))}
          </select>
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon.Plus size={13} />}
            disabled={!pickerValue}
            onClick={() => { if (pickerValue) { onAddMember(Number(pickerValue)); setPickerValue(""); } }}
          >
            {t("teams.card.addMember")}
          </Button>
        </div>
      )}
    </div>
  );
}
