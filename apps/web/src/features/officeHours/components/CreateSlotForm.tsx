import { useState } from "react";
import axios from "axios";
import { useTranslation } from "react-i18next";
import { useCreateSlot } from "../hooks/useOfficeHours";
import { localDatetimeToIso } from "../../../utils/date";
import { useMySubjects } from "../../subjects";
import { Button } from "@tapizlabs/ui";
import { FormError } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface CreateSlotFormProps {
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

const labelCls = "mb-1.5 block text-xs font-semibold uppercase tracking-wide text-txt-3";
const inputCls = "w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none focus:border-primary-300";

export function CreateSlotForm({ isOpen, onDone }: CreateSlotFormProps) {
  const { t } = useTranslation("subjects");
  const { data: subjects = [] } = useMySubjects();
  const [subjectId,    setSubjectId]    = useState("");
  const [startsAt,     setStartsAt]     = useState("");
  const [endsAt,       setEndsAt]       = useState("");
  const [location,     setLocation]     = useState("");
  const [maxBookings,  setMaxBookings]  = useState(1);
  const [notes,        setNotes]        = useState("");
  const [error,        setError]        = useState<string | null>(null);

  // Reset form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setSubjectId(""); setStartsAt(""); setEndsAt("");
      setLocation(""); setMaxBookings(1); setNotes(""); setError(null);
    }
  }

  const { mutate, isPending } = useCreateSlot();

  const handleSubmit = () => {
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
        onSuccess: () => onDone(true),
        onError: (err) => {
          setError(axios.isAxiosError(err)
            ? (err.response?.data?.message ?? t("officeHours.form.createError"))
            : t("officeHours.form.createError"));
        },
      },
    );
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={t("officeHours.form.title")}
      subtitle={t("officeHours.form.subtitle")}
      icon={<Icon.OfficeHours size={18} className="text-primary-300" />}
      closeLabel={t("officeHours.form.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("officeHours.form.saving") : t("officeHours.form.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("officeHours.form.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t("officeHours.form.locationLabel")}</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} placeholder={t("officeHours.form.locationPlaceholder")} className={inputCls} maxLength={200} />
          </div>
          <div>
            <label className={labelCls}>{t("officeHours.form.maxBookingsLabel")}</label>
            <input type="number" value={maxBookings} onChange={(e) => setMaxBookings(Number(e.target.value))} min={1} max={100} className={inputCls} />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t("officeHours.form.notesLabel")}</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={inputCls} maxLength={1000} />
        </div>

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
