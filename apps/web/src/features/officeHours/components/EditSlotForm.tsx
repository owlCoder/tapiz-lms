import { useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { useUpdateSlot } from "../hooks/useOfficeHours";
import { isoToLocalDatetimeInput, localDatetimeToIso } from "../../../utils/date";
import { useMySubjects } from "../../subjects";
import type { SlotDto } from "@tapizlabs/sdk/resources/officeHours/officeHoursService";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface EditSlotFormProps {
  slot: SlotDto;
  onDone: (ok: boolean) => void;
}

const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3";
const inputCls = "w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300";

export function EditSlotForm({ slot, onDone }: EditSlotFormProps) {
  const { t } = useTranslation("subjects");
  const { data: subjects = [] } = useMySubjects();

  const [subjectId,   setSubjectId]   = useState(slot.subjectId != null ? String(slot.subjectId) : "");
  const [startsAt,    setStartsAt]    = useState(isoToLocalDatetimeInput(slot.startsAt));
  const [endsAt,      setEndsAt]      = useState(isoToLocalDatetimeInput(slot.endsAt));
  const [location,    setLocation]    = useState(slot.location);
  const [maxBookings, setMaxBookings] = useState(slot.maxBookings);
  const [notes,       setNotes]       = useState(slot.notes);
  const [error,       setError]       = useState<string | null>(null);

  const { mutate, isPending } = useUpdateSlot();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!startsAt || !endsAt) { setError(t("officeHours.form.dateRequired")); return; }
    if (new Date(startsAt) <= new Date()) { setError(t("officeHours.form.startInFuture")); return; }
    if (new Date(endsAt) <= new Date(startsAt)) { setError(t("officeHours.form.endAfterStart")); return; }
    mutate(
      {
        slotId: slot.id,
        data: {
          subjectId: subjectId ? Number(subjectId) : null,
          startsAt: localDatetimeToIso(startsAt) ?? startsAt,
          endsAt: localDatetimeToIso(endsAt) ?? endsAt,
          location,
          maxBookings,
          notes,
        },
      },
      {
        onSuccess: () => onDone(true),
        onError: (err) => {
          setError(axios.isAxiosError(err)
            ? (err.response?.data?.message ?? t("officeHours.form.updateError"))
            : t("officeHours.form.updateError"));
        },
      },
    );
  };

  return (
    <div className="border border-border-hi border-t-2 border-t-primary-300 bg-ink-200 p-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-primary-300/15 bg-primary-300/8">
            <Icon.Edit size={14} className="text-primary-300" />
          </div>
          <div>
            <p className="text-sm font-semibold text-txt-1">{t("officeHours.form.editTitle")}</p>
            <p className="text-[10px] uppercase tracking-[.12em] text-txt-4">{t("officeHours.form.subtitle")}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {subjects.length > 0 && (
            <div className="sm:col-span-1">
              <label className={labelCls}>{t("officeHours.form.subjectLabel")}</label>
              <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputCls}>
                <option value="">{t("officeHours.form.subjectPlaceholder")}</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}{s.academicYear ? ` · ${s.academicYear}` : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className={labelCls}>{t("officeHours.form.startsAtLabel")}</label>
            <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>{t("officeHours.form.endsAtLabel")}</label>
            <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputCls} required />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className={labelCls}>{t("officeHours.form.locationLabel")}</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t("officeHours.form.locationPlaceholder")} className={inputCls} maxLength={200} />
          </div>
          <div>
            <label className={labelCls}>{t("officeHours.form.maxBookingsLabel")}</label>
            <input type="number" value={maxBookings} onChange={(e) => setMaxBookings(Number(e.target.value))} min={1} max={100} className={inputCls} />
          </div>
          <div>
            <label className={labelCls}>{t("officeHours.form.notesLabel")}</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={1} className={inputCls} maxLength={1000} />
          </div>
        </div>

        <FormError message={error} />

        <div className="flex items-center gap-2 border-t border-t-border pt-1">
          <Button type="submit" size="sm" icon={<Icon.Check size={13} />} loading={isPending}>
            {isPending ? t("officeHours.form.saving") : t("officeHours.form.save")}
          </Button>
          <Button type="button" variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={() => onDone(false)}>
            {t("officeHours.form.cancel")}
          </Button>
        </div>
      </form>
    </div>
  );
}
