import { useState, type FormEvent } from "react";
import type { Team } from "@tapizlabs/sdk/teams";
import { BaseModal, Button, Check, EmptyState, FormError, Input, Plus, Table, UserPlus, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useApiError } from "../../../shared/hooks/useApiError";
import { NewScoreColumnForm, useScoreColumnOptions } from "../../scoresheet";
import { useCreateTeam, useUpdateTeam } from "../hooks/useTeams";
import { ChoiceRow } from "../../../shared/components/ui/ChoiceRow";

interface TeamFormDialogProps {
  subjectId: number;
  /** The team being changed; without it a new one is made. */
  team?: Team;
  onClose: () => void;
  /** The team was saved; a new one passes its id. */
  onSaved: (teamId: number) => void;
}

/** Name of a team and the score sheet column its points go to. */
export function TeamFormDialog({ subjectId, team, onClose, onSaved }: TeamFormDialogProps) {
  const { t } = useNamespace(["subjects", "knowledge"]);
  const { resolveApiError } = useApiError();
  const { sheets, scoreColumns } = useScoreColumnOptions(subjectId);
  const create = useCreateTeam(subjectId);
  const update = useUpdateTeam(subjectId);
  const [name, setName] = useState(team?.name ?? "");
  const [columnId, setColumnId] = useState<number | null>(team?.scoreColumnId ?? null);
  const [addingColumn, setAddingColumn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const saving = create.isPending || update.isPending;

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || saving) return;
    setError(null);
    try {
      if (team) {
        await update.mutateAsync({ teamId: team.id, name: trimmed, scoreColumnId: columnId });
        onSaved(team.id);
      } else {
        const created = await create.mutateAsync({ name: trimmed, scoreColumnId: columnId });
        onSaved(created.data.id);
      }
    } catch (failure) {
      setError(resolveApiError(failure, t(team ? "teams.form.updateError" : "teams.form.createError")));
    }
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      closeOnBackdrop={false}
      icon={team ? <Check size={18} /> : <UserPlus size={18} />}
      title={t(team ? "teams.form.editTitle" : "teams.form.createTitle")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} disabled={saving} onClick={onClose}>{t("teams.cancel")}</Button>
          <Button variant="primary" icon={<Check size={15} />} loading={saving} disabled={!name.trim()} onClick={() => void submit()}>
            {t(team ? "teams.form.save" : "teams.form.create")}
          </Button>
        </>
      )}
    >
      <form noValidate onSubmit={(event) => void submit(event)} className="space-y-4">
        <FormError message={error} />
        <div>
          <label className="label" htmlFor="team-name">{t("teams.form.nameLabel")}</label>
          <Input id="team-name" autoFocus value={name} maxLength={100} placeholder={t("teams.form.namePlaceholder")} onChange={(event) => setName(event.target.value)} />
        </div>
        <button type="submit" hidden />
      </form>

      <div className="mt-4">
        <p className="label" id="team-column">{t("teams.form.columnLabel")}</p>
        {sheets.length === 0 ? (
          <EmptyState size="inline" icon={<Table />} title={t("teams.form.noSheets")} description={t("teams.form.noSheetsHint")} />
        ) : (
          <>
            <ul role="radiogroup" aria-labelledby="team-column" className="max-h-56 overflow-y-auto rounded-xl border border-border">
              <ChoiceRow label={t("teams.form.noColumn")} checked={columnId === null} onSelect={() => setColumnId(null)} />
              {scoreColumns.map((column) => (
                <ChoiceRow
                  key={column.id}
                  label={column.name}
                  hint={[column.sheetName, column.maxPoints != null ? t("teams.form.maxPoints", { value: column.maxPoints }) : null].filter(Boolean).join(" · ")}
                  checked={columnId === column.id}
                  onSelect={() => setColumnId(column.id)}
                />
              ))}
            </ul>
            <div className="mt-2">
              {addingColumn ? (
                <NewScoreColumnForm subjectId={subjectId} sheets={sheets} onCreated={(created) => { setColumnId(created); setAddingColumn(false); }} onCancel={() => setAddingColumn(false)} />
              ) : (
                <Button size="sm" variant="ghost" icon={<Plus size={15} />} onClick={() => setAddingColumn(true)}>{t("teams.form.newColumn")}</Button>
              )}
            </div>
          </>
        )}
      </div>
    </BaseModal>
  );
}
