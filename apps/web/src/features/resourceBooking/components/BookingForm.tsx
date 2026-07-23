import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useBookableResources, useCreateBooking } from "../hooks/useResourceBooking";
import { localDatetimeToIso } from "../../../utils/date";
import { useApiError } from "../../../shared/hooks/useApiError";
import { Button, FormError, SidePanel } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";

interface BookingFormProps {
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

const labelCls = "mb-1.5 block text-xs font-semibold text-txt-3";
const inputCls = "input-field";

export function BookingForm({ isOpen, onDone }: BookingFormProps) {
  const { t } = useTranslation("resourceBooking");
  const { resolveApiError } = useApiError();
  const { data: resources = [] } = useBookableResources();

  const [resourceId, setResourceId] = useState("");
  const [startTime,  setStartTime]  = useState("");
  const [endTime,    setEndTime]    = useState("");
  const [purpose,    setPurpose]    = useState("");
  const [error,      setError]      = useState<string | null>(null);

  // Reset form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setResourceId(""); setStartTime(""); setEndTime(""); setPurpose(""); setError(null);
    }
  }

  const { mutate, isPending } = useCreateBooking();

  const handleSubmit = () => {
    setError(null);
    if (!resourceId) { setError(t("booking.resourceRequired")); return; }
    if (!startTime || !endTime) { setError(t("booking.dateRequired")); return; }
    if (new Date(startTime) <= new Date()) { setError(t("booking.startInFuture")); return; }
    if (new Date(endTime) <= new Date(startTime)) { setError(t("booking.endAfterStart")); return; }

    mutate(
      {
        resourceId: Number(resourceId),
        startTime: localDatetimeToIso(startTime) ?? startTime,
        endTime: localDatetimeToIso(endTime) ?? endTime,
        purpose,
      },
      {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("booking.createError"))),
      },
    );
  };

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={t("page.newBooking")}
      subtitle={t("page.subtitle")}
      icon={<Icon.Monitor size={18} className="text-primary-300" />}
      closeLabel={t("booking.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("booking.saving") : t("booking.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("booking.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <div>
          <label className={labelCls}>{t("booking.resourceLabel")}</label>
          <select value={resourceId} onChange={(e) => setResourceId(e.target.value)} className={inputCls} required>
            <option value="">{t("booking.resourcePlaceholder")}</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name} ({t(`type.${r.type}`)})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>{t("booking.startLabel")}</label>
            <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={inputCls} required />
          </div>
          <div>
            <label className={labelCls}>{t("booking.endLabel")}</label>
            <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={inputCls} required />
          </div>
        </div>

        <div>
          <label className={labelCls}>{t("booking.purposeLabel")}</label>
          <textarea value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={2} className={inputCls} maxLength={500} placeholder={t("booking.purposePlaceholder")} />
        </div>

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
