import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, FormError, Input, OfficeHours, Select, Textarea, X } from "@stative/ui";
import type { SlotDto } from "@stative/sdk/office-hours";
import { Stepper } from "../../../shared/components/ui/Stepper";
import { useApiError } from "../../../shared/hooks/useApiError";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { useMySubjects } from "../../subjects";
import { latestYears } from "../../../shared/models/courses";
import { useCreateSlot, useUpdateSlot } from "../hooks/useOfficeHours";
import { DateTimeField } from "../../../shared/components/ui/date/DateTimeField";

interface SlotFormDialogProps {
  /** The slot being changed; null to make a new one. */
  slot: SlotDto | null;
  onDone: () => void;
  onClose: () => void;
}

const LABEL = "text-xs font-semibold text-txt-3";

/** An hour after `value`, in the form a date field takes. */
function hourLater(value: string): string {
  return isoToLocalDatetimeInput(new Date(new Date(value).getTime() + 60 * 60 * 1000).toISOString());
}

export function SlotFormDialog({ slot, onDone, onClose }: SlotFormDialogProps) {
  const { t } = useTranslation("subjects");
  const { resolveApiError } = useApiError();
  const { data: subjects = [] } = useMySubjects();
  const create = useCreateSlot();
  const update = useUpdateSlot();
  const [subjectId, setSubjectId] = useState(slot?.subjectId != null ? String(slot.subjectId) : "");
  const [startsAt, setStartsAt] = useState(slot ? isoToLocalDatetimeInput(slot.startsAt) : "");
  const [endsAt, setEndsAt] = useState(slot ? isoToLocalDatetimeInput(slot.endsAt) : "");
  const [location, setLocation] = useState(slot?.location ?? "");
  const [maxBookings, setMaxBookings] = useState(slot?.maxBookings ?? 1);
  const [notes, setNotes] = useState(slot?.notes ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    setError(null);
    if (!subjectId) { setError(t("officeHours.form.subjectRequired")); return; }
    if (!startsAt || !endsAt) { setError(t("officeHours.form.dateRequired")); return; }
    if (new Date(startsAt) <= new Date()) { setError(t("officeHours.form.startInFuture")); return; }
    if (new Date(endsAt) <= new Date(startsAt)) { setError(t("officeHours.form.endAfterStart")); return; }
    const data = {
      subjectId: Number(subjectId),
      startsAt: localDatetimeToIso(startsAt) ?? startsAt,
      endsAt: localDatetimeToIso(endsAt) ?? endsAt,
      location,
      maxBookings,
      notes,
    };
    const failed = (key: string) => (err: unknown) => setError(resolveApiError(err, t(key)));
    if (slot) update.mutate({ slotId: slot.id, data }, { onSuccess: onDone, onError: failed("officeHours.form.updateError") });
    else create.mutate(data, { onSuccess: onDone, onError: failed("officeHours.form.createError") });
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={slot ? t("officeHours.form.editTitle") : t("officeHours.form.title")}
      icon={<OfficeHours size={20} />}
      footer={
        <>
          <Button type="button" variant="secondary" icon={<X size={14} />} onClick={onClose}>{t("officeHours.form.cancel")}</Button>
          <Button type="button" variant="primary" icon={<Check size={14} />} loading={create.isPending || update.isPending} onClick={submit}>
            {slot ? t("officeHours.form.saveEdit") : t("officeHours.form.save")}
          </Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>{t("officeHours.form.subjectLabel")}</span>
          <Select value={subjectId} onChange={(event) => setSubjectId(event.target.value)} required>
            <option value="">{t("officeHours.form.subjectPlaceholder")}</option>
            {latestYears(subjects, Number(subjectId) || null).map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}{subject.academicYear ? ` · ${subject.academicYear}` : ""}</option>
            ))}
          </Select>
        </label>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>{t("officeHours.form.startsAtLabel")}</span>
            <DateTimeField
              value={startsAt}
              onChange={setStartsAt}
              // The usual slot lasts an hour, so the end is filled in once the start is chosen.
              onDone={() => { if (startsAt && !endsAt) setEndsAt(hourLater(startsAt)); }}
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={LABEL}>{t("officeHours.form.endsAtLabel")}</span>
            <DateTimeField value={endsAt} onChange={setEndsAt} min={startsAt || undefined} required />
          </label>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>{t("officeHours.form.locationLabel")}</span>
          <Input value={location} onChange={(event) => setLocation(event.target.value)} placeholder={t("officeHours.form.locationPlaceholder")} maxLength={200} />
        </label>
        <div className="flex items-center justify-between gap-3">
          <span className={LABEL}>{t("officeHours.form.maxBookingsLabel")}</span>
          <Stepper
            label={t("officeHours.form.maxBookingsLabel")}
            value={maxBookings}
            min={1}
            max={100}
            decreaseLabel={t("officeHours.form.decrease")}
            increaseLabel={t("officeHours.form.increase")}
            onChange={setMaxBookings}
          />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className={LABEL}>{t("officeHours.form.notesLabel")}</span>
          <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} maxLength={1000} />
        </label>
        <FormError message={error} />
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}
