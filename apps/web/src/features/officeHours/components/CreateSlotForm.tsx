import { useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { useCreateSlot } from "../hooks/useOfficeHours";
import { localDatetimeToIso } from "../../../utils/date";
import { useMySubjects } from "../../subjects";
import { Button } from "../../../shared/components/ui/forms/Button";
import { FormError } from "../../../shared/components/ui/feedback/FormError";
import * as Icon from "../../../shared/components/icons";

interface CreateSlotFormProps {
  onDone: () => void;
}

const inputCls = "w-full border border-border bg-ink-400 px-2.5 py-1.5 text-[13px] text-txt-1 outline-none focus:border-primary-300";

export function CreateSlotForm({ onDone }: CreateSlotFormProps) {
  const { t } = useTranslation("subjects");
  const { data: subjects = [] } = useMySubjects();
  const [subjectId,    setSubjectId]    = useState("");
  const [startsAt,    setStartsAt]    = useState("");
  const [endsAt,      setEndsAt]      = useState("");
  const [location,    setLocation]    = useState("");
  const [maxBookings, setMaxBookings] = useState(1);
  const [notes,       setNotes]       = useState("");
  const [error,       setError]       = useState<string | null>(null);

  const { mutate, isPending } = useCreateSlot();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (subjects.length > 0 && !subjectId) { setError(t("officeHours.form.subjectRequired")); return; }
    if (!startsAt || !endsAt) { setError(t("officeHours.form.dateRequired")); return; }
    if (new Date(startsAt) <= new Date()) { setError(t("officeHours.form.startInFuture")); return; }
    if (new Date(endsAt) <= new Date(startsAt)) { setError(t("officeHours.form.endAfterStart")); return; }
    mutate(
      {
        subjectId: subjectId ? Number(subjectId) : null,
        startsAt: localDatetimeToIso(startsAt) ?? startsAt,
        endsAt: localDatetimeToIso(endsAt) ?? endsAt,
        location,
        maxBookings,
        notes,
      },
      {
        onSuccess: onDone,
        onError: (err) => {
          if (axios.isAxiosError(err)) {
            setError(err.response?.data?.message ?? t("officeHours.form.createError"));
            return;
          }
          setError(t("officeHours.form.createError"));
        },
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-primary-300/15 bg-primary-300/8">
          <Icon.OfficeHours size={14} className="text-primary-300" />
        </div>
        <div>
          <p className="text-sm font-semibold text-txt-1">{t("officeHours.form.title")}</p>
          <p className="text-[10px] uppercase tracking-[.12em] text-txt-4">{t("officeHours.form.subtitle")}</p>
        </div>
      </div>
      {subjects.length > 0 && (
        <div>
          <label className="mb-1 block text-xs font-medium text-txt-2">{t("officeHours.form.subjectLabel")}</label>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={inputCls}>
            <option value="">{t("officeHours.form.subjectPlaceholder")}</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
        </div>
      )}
      <div className="grid grid-cols-1 gap-3 xl:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs font-medium text-txt-2">{t("officeHours.form.startsAtLabel")}</label>
          <input type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className={inputCls} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-txt-2">{t("officeHours.form.endsAtLabel")}</label>
          <input type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} className={inputCls} required />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-txt-2">{t("officeHours.form.locationLabel")}</label>
          <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t("officeHours.form.locationPlaceholder")} className={inputCls} maxLength={200} />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-txt-2">{t("officeHours.form.maxBookingsLabel")}</label>
          <input
            type="number"
            value={maxBookings}
            onChange={(e) => setMaxBookings(Number(e.target.value))}
            min={1}
            max={100}
            className={inputCls}
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-txt-2">{t("officeHours.form.notesLabel")}</label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputCls} maxLength={1000} />
      </div>
      <FormError message={error} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="submit" size="sm" icon={<Icon.Check size={13} />} loading={isPending} className="w-full sm:w-auto">
          {isPending ? t("officeHours.form.saving") : t("officeHours.form.save")}
        </Button>
        <Button type="button" variant="ghost" size="sm" icon={<Icon.X size={13} />} onClick={onDone} className="w-full sm:w-auto">
          {t("officeHours.form.cancel")}
        </Button>
      </div>
    </form>
  );
}
