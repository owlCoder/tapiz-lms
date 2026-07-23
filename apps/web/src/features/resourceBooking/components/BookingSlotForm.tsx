import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { ResourceDto } from "@tapizlabs/sdk/resource-booking";
import { useCreateBooking, useRequestBooking } from "../hooks/useResourceBooking";
import { localDatetimeToIso, isoToLocalDatetimeInput } from "../../../utils/date";
import { useApiError } from "../../../shared/hooks/useApiError";
import { Button, FormError, SidePanel, Switch } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";

interface SlotRange {
  startTime: Date;
  endTime: Date;
}

interface BookingSlotFormProps {
  /** "fm" creates a confirmed booking (optionally guest); "assistant" submits a pending request. */
  mode: "fm" | "assistant";
  resource: ResourceDto | null;
  initialSlot: SlotRange | null;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

export function BookingSlotForm({ mode, resource, initialSlot, isOpen, onDone }: BookingSlotFormProps) {
  const { t } = useTranslation("resourceBooking");
  const { resolveApiError } = useApiError();

  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [purpose, setPurpose] = useState("");
  const [isGuest, setIsGuest] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Reset/prefill the form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setStartTime(initialSlot ? isoToLocalDatetimeInput(initialSlot.startTime.toISOString()) : "");
      setEndTime(initialSlot ? isoToLocalDatetimeInput(initialSlot.endTime.toISOString()) : "");
      setPurpose("");
      setIsGuest(false);
      setGuestName("");
      setGuestEmail("");
      setError(null);
    }
  }

  const { mutate: createBooking, isPending: creating } = useCreateBooking();
  const { mutate: requestBooking, isPending: requesting } = useRequestBooking();
  const isPending = creating || requesting;

  const handleSubmit = () => {
    setError(null);
    if (!resource) return;
    if (!startTime || !endTime) { setError(t("booking.dateRequired")); return; }
    if (new Date(endTime) <= new Date(startTime)) { setError(t("booking.endAfterStart")); return; }
    if (mode === "fm" && isGuest && (!guestName.trim() || !guestEmail.trim())) {
      setError(t("guest.incomplete"));
      return;
    }

    const base = {
      resourceId: resource.id,
      startTime: localDatetimeToIso(startTime) ?? startTime,
      endTime: localDatetimeToIso(endTime) ?? endTime,
      purpose,
    };

    if (mode === "fm") {
      createBooking(
        {
          ...base,
          guestName: isGuest ? guestName.trim() : undefined,
          guestEmail: isGuest ? guestEmail.trim() : undefined,
        },
        {
          onSuccess: () => onDone(true),
          onError: (err) => setError(resolveApiError(err, t("booking.createError"))),
        },
      );
    } else {
      requestBooking(base, {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("request.createError"))),
      });
    }
  };

  const title = mode === "fm" ? t("page.newBooking") : t("request.title");
  const subtitle = resource?.name ?? "";

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={() => onDone(false)}
      title={title}
      subtitle={subtitle}
      icon={<Icon.CalendarMonth size={18} className="text-primary-300" />}
      closeLabel={t("booking.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" fullWidth icon={<Icon.Check size={14} />} loading={isPending} onClick={handleSubmit}>
            {isPending ? t("booking.saving") : mode === "fm" ? t("booking.save") : t("request.save")}
          </Button>
          <Button type="button" variant="secondary" fullWidth icon={<Icon.X size={14} />} onClick={() => onDone(false)}>
            {t("booking.cancel")}
          </Button>
        </div>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label={t("booking.startLabel")}>
            <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className={iS} required />
          </Field>
          <Field label={t("booking.endLabel")}>
            <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} className={iS} required />
          </Field>
        </div>

        <Field label={t("booking.purposeLabel")}>
          <textarea value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={2} className={iS} maxLength={500} placeholder={t("booking.purposePlaceholder")} />
        </Field>

        {mode === "fm" && (
          <>
            <Switch
              checked={isGuest}
              onChange={setIsGuest}
              label={t("guest.toggleLabel")}
              description={t("guest.toggleDescription")}
            />
            {isGuest && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label={t("guest.nameLabel")}>
                  <input type="text" value={guestName} onChange={(e) => setGuestName(e.target.value)} className={iS} maxLength={200} required />
                </Field>
                <Field label={t("guest.emailLabel")}>
                  <input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className={iS} maxLength={150} required />
                </Field>
              </div>
            )}
          </>
        )}

        {mode === "assistant" && (
          <p className="text-xs text-txt-4">{t("request.orgContextHint")}</p>
        )}

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
