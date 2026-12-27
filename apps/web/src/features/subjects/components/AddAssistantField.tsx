import { useState } from "react";
import { Avatar, Button, Input, UserPlus } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAddAssistant, useAllAssistants } from "../hooks/useSubjectQueries";

interface AddAssistantFieldProps {
  subjectId: number;
  assignedIds: number[];
  onShowToast: (msg: string, ok: boolean) => void;
}

/** Finds a colleague by name or e-mail and adds them to the subject. */
export function AddAssistantField({ subjectId, assignedIds, onShowToast }: AddAssistantFieldProps) {
  const { t } = useNamespace("subjects");
  const [value, setValue] = useState("");
  const { data: everyone = [] } = useAllAssistants();
  const addMutation = useAddAssistant(subjectId);
  const query = value.trim().toLowerCase();
  const matches = query
    ? everyone.filter((a) => !assignedIds.includes(a.id) && `${a.firstName} ${a.lastName} ${a.email}`.toLowerCase().includes(query)).slice(0, 6)
    : [];

  const add = (email: string) => {
    if (!email) return;
    addMutation.mutate(email, {
      onSuccess: () => {
        setValue("");
        onShowToast(t("assistants.toastAdded"), true);
      },
      onError: (error: Error) => onShowToast(t(error.message === "NOT_FOUND" ? "assistants.toastNotFound" : "assistants.toastAddError"), false),
    });
  };

  return (
    <div className="border-t border-(--tapiz-card-border) px-4 py-3">
      <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); add(query); }}>
        <label className="min-w-0 flex-1 basis-56">
          <span className="label">{t("assistants.addLabel")}</span>
          <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder={t("assistants.searchPlaceholder")} autoComplete="off" />
        </label>
        <Button type="submit" variant="secondary" icon={<UserPlus size={15} />} loading={addMutation.isPending} disabled={!query}>{t("assistants.add")}</Button>
      </form>
      {matches.length > 0 && (
        <ul className="mt-2 overflow-hidden rounded-xl border border-border">
          {matches.map((a) => (
            <li key={a.id} className="border-t border-border first:border-t-0">
              <button type="button" onClick={() => add(a.email)} className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left hover:bg-ink-300">
                <Avatar name={`${a.firstName} ${a.lastName}`} size="sm" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-txt-1">{a.firstName} {a.lastName}</span>
                  <span className="block truncate text-xs text-txt-3">{a.email}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs text-txt-3">{t("assistants.addHint")}</p>
    </div>
  );
}
