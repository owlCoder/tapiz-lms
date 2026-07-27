import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { TimetableChangeType, TimetableEntryDto, TimetableEntryWithNamesDto } from "@tapizlabs/sdk/timetable";
import { useSubmitChangeRequest } from "../hooks/useTimetable";
import { useApiError } from "../../../shared/hooks/useApiError";
import { BaseModal, Button, FormError, Select } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";

// swap_instructor/change_room are omitted: submitting them requires picking a specific colleague
// or room, and this form has no picker for either (assistants can't call the FM-only
// rooms/subject-assistants lookups). The backend now rejects those changeTypes without their
// required proposed field (400), so offering them here would just be a dead end for the user.
const CHANGE_TYPES: TimetableChangeType[] = ["change_time", "cancel_entry", "other"];

interface ChangeRequestFormProps {
  entry: TimetableEntryDto | TimetableEntryWithNamesDto | null;
  onDone: (ok: boolean) => void;
}

export function ChangeRequestForm({ entry, onDone }: ChangeRequestFormProps) {
  const { t } = useTranslation("timetable");
  const { resolveApiError } = useApiError();

  const [changeType, setChangeType] = useState<TimetableChangeType>("change_time");
  const [reason, setReason] = useState("");
  const [proposedDayOfWeek, setProposedDayOfWeek] = useState("");
  const [proposedStartTime, setProposedStartTime] = useState("");
  const [proposedEndTime, setProposedEndTime] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { mutate: submit, isPending } = useSubmitChangeRequest();

  if (!entry) return null;

  const handleSubmit = () => {
    setError(null);
    submit(
      {
        entryId: entry.id,
        changeType,
        proposedDayOfWeek: proposedDayOfWeek ? Number(proposedDayOfWeek) : undefined,
        proposedStartTime: proposedStartTime || undefined,
        proposedEndTime: proposedEndTime || undefined,
        reason: reason.trim(),
      },
      {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("changeRequest.error"))),
      },
    );
  };

  return (
    <BaseModal isOpen={entry != null} onClose={() => onDone(false)} title={t("changeRequest.title")} subtitle={t("changeRequest.subtitle")} icon={<Icon.Edit size={18} className="text-primary-300" />}>
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <Field label={t("changeRequest.typeLabel")}>
          <Select value={changeType} onChange={(e) => setChangeType(e.target.value as TimetableChangeType)} className={iS}>
            {CHANGE_TYPES.map((ct) => (
              <option key={ct} value={ct}>{t(`changeType.${ct}`)}</option>
            ))}
          </Select>
        </Field>

        {changeType === "change_time" && (
          <div className="grid grid-cols-3 gap-2">
            <Field label={t("entryForm.dayLabel")}>
              <Select value={proposedDayOfWeek} onChange={(e) => setProposedDayOfWeek(e.target.value)} className={iS}>
                <option value="">-</option>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <option key={d} value={d}>{t(`day.${d}`)}</option>
                ))}
              </Select>
            </Field>
            <Field label={t("entryForm.startTimeLabel")}>
              <input type="time" value={proposedStartTime} onChange={(e) => setProposedStartTime(e.target.value)} className={iS} />
            </Field>
            <Field label={t("entryForm.endTimeLabel")}>
              <input type="time" value={proposedEndTime} onChange={(e) => setProposedEndTime(e.target.value)} className={iS} />
            </Field>
          </div>
        )}

        <Field label={t("changeRequest.reasonLabel")}>
          <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} className={iS} maxLength={1000} placeholder={t("changeRequest.reasonPlaceholder")} />
        </Field>

        <FormError message={error} />

        <div className="flex gap-2">
          <Button type="submit" fullWidth icon={<Icon.Check size={14} />} loading={isPending}>
            {isPending ? t("changeRequest.sending") : t("changeRequest.send")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("form.cancel")}
          </Button>
        </div>
      </form>
    </BaseModal>
  );
}
