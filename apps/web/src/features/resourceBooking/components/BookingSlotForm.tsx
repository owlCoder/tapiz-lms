import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import type { BookingType, ResourceDto } from "@tapizlabs/sdk/resource-booking";
import { facultyManagerService, type FMAssistantRow } from "../../facultyManager";
import type { BookingTarget } from "./ResourcePicker";
import { RoomEquipmentPicker } from "./RoomEquipmentPicker";
import { useCreateBooking, useRequestBooking, useRoomEquipmentForBooking } from "../hooks/useResourceBooking";
import { localDatetimeToIso, isoToLocalDatetimeInput } from "../../../utils/date";
import { useApiError } from "../../../shared/hooks/useApiError";
import { Button, FormError, Select, SidePanel, Switch } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { adminInputClass as iS, Field } from "../../admin";

interface SlotRange {
  startTime: Date;
  endTime: Date;
}

interface BookingSlotFormProps {
  /** "fm" creates a confirmed booking (optionally guest); "assistant" submits a pending request. */
  mode: "fm" | "assistant";
  target: BookingTarget | null;
  /** Standalone-bookable equipment catalog, offered as extras on top of a room booking. */
  bookableResources: ResourceDto[];
  initialSlot: SlotRange | null;
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

const BOOKING_TYPES: BookingType[] = ["lecture", "exercise", "meeting", "defense", "other"];

export function BookingSlotForm({ mode, target, bookableResources, initialSlot, isOpen, onDone }: BookingSlotFormProps) {
  const { t } = useTranslation("resourceBooking");
  const { resolveApiError } = useApiError();

  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [bookingType, setBookingType] = useState<BookingType>("lecture");
  const [purpose, setPurpose] = useState("");
  const [candidateName, setCandidateName] = useState("");
  const [mentorName, setMentorName] = useState("");
  const [thesisTitle, setThesisTitle] = useState("");
  const [extraEquipmentIds, setExtraEquipmentIds] = useState<number[]>([]);
  const [isGuest, setIsGuest] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [bookedForAssistantId, setBookedForAssistantId] = useState("");
  const [error, setError] = useState<string | null>(null);

  const roomId = target?.kind === "room" ? target.room.id : 0;
  const { data: fixedEquipment = [] } = useRoomEquipmentForBooking(roomId);

  const { data: assistants = [] } = useQuery<FMAssistantRow[]>({
    queryKey: ["facultyManager", "assistants"],
    queryFn: () => facultyManagerService.getAssistants().then((r) => r.data),
    enabled: mode === "fm" && isOpen,
    staleTime: 5 * 60 * 1000,
  });

  // Reset/prefill the form when the panel opens (it stays mounted for the close animation).
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setStartTime(initialSlot ? isoToLocalDatetimeInput(initialSlot.startTime.toISOString()) : "");
      setEndTime(initialSlot ? isoToLocalDatetimeInput(initialSlot.endTime.toISOString()) : "");
      setBookingType("lecture");
      setPurpose("");
      setCandidateName("");
      setMentorName("");
      setThesisTitle("");
      setExtraEquipmentIds([]);
      setIsGuest(false);
      setGuestName("");
      setGuestEmail("");
      setBookedForAssistantId("");
      setError(null);
    }
  }

  const { mutate: createBooking, isPending: creating } = useCreateBooking();
  const { mutate: requestBooking, isPending: requesting } = useRequestBooking();
  const isPending = creating || requesting;

  const toggleExtraEquipment = (resourceId: number) => {
    setExtraEquipmentIds((prev) => (prev.includes(resourceId) ? prev.filter((id) => id !== resourceId) : [...prev, resourceId]));
  };

  const handleSubmit = () => {
    setError(null);
    if (!target) return;
    if (!startTime || !endTime) { setError(t("booking.dateRequired")); return; }
    if (new Date(endTime) <= new Date(startTime)) { setError(t("booking.endAfterStart")); return; }
    if (mode === "fm" && isGuest && (!guestName.trim() || !guestEmail.trim())) {
      setError(t("guest.incomplete"));
      return;
    }
    if (bookingType === "defense" && (!candidateName.trim() || !mentorName.trim() || !thesisTitle.trim())) {
      setError(t("defense.incomplete"));
      return;
    }

    const base = {
      roomId: target.kind === "room" ? target.room.id : undefined,
      resourceId: target.kind === "resource" ? target.resource.id : undefined,
      startTime: localDatetimeToIso(startTime) ?? startTime,
      endTime: localDatetimeToIso(endTime) ?? endTime,
      bookingType,
      purpose: bookingType === "defense" ? "" : purpose,
      candidateName: bookingType === "defense" ? candidateName.trim() : undefined,
      mentorName: bookingType === "defense" ? mentorName.trim() : undefined,
      thesisTitle: bookingType === "defense" ? thesisTitle.trim() : undefined,
      extraEquipment: target.kind === "room" ? extraEquipmentIds.map((resourceId) => ({ resourceId, quantity: 1 })) : undefined,
    };

    if (mode === "fm") {
      createBooking(
        {
          ...base,
          guestName: isGuest ? guestName.trim() : undefined,
          guestEmail: isGuest ? guestEmail.trim() : undefined,
          bookedForAssistantId: !isGuest && bookedForAssistantId ? Number(bookedForAssistantId) : undefined,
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
  const subtitle = target ? (target.kind === "room" ? target.room.name : target.resource.name) : "";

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

        <Field label={t("booking.typeLabel")}>
          <Select value={bookingType} onChange={(e) => setBookingType(e.target.value as BookingType)} className={iS}>
            {BOOKING_TYPES.map((bt) => (
              <option key={bt} value={bt}>{t(`bookingType.${bt}`)}</option>
            ))}
          </Select>
        </Field>

        {bookingType === "defense" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label={t("defense.candidateLabel")}>
              <input type="text" value={candidateName} onChange={(e) => setCandidateName(e.target.value)} className={iS} maxLength={200} required />
            </Field>
            <Field label={t("defense.mentorLabel")}>
              <input type="text" value={mentorName} onChange={(e) => setMentorName(e.target.value)} className={iS} maxLength={200} required />
            </Field>
            <div className="sm:col-span-2">
              <Field label={t("defense.thesisTitleLabel")}>
                <input type="text" value={thesisTitle} onChange={(e) => setThesisTitle(e.target.value)} className={iS} maxLength={300} required />
              </Field>
            </div>
          </div>
        ) : (
          <Field label={t("booking.purposeLabel")}>
            <textarea value={purpose} onChange={(e) => setPurpose(e.target.value)} rows={2} className={iS} maxLength={500} placeholder={t("booking.purposePlaceholder")} />
          </Field>
        )}

        {target?.kind === "room" && (
          <RoomEquipmentPicker
            fixedEquipment={fixedEquipment}
            bookableResources={bookableResources}
            selectedResourceIds={extraEquipmentIds}
            onToggle={toggleExtraEquipment}
          />
        )}

        {mode === "fm" && (
          <>
            <Field label={t("bookedFor.label")}>
              <Select
                value={bookedForAssistantId}
                onChange={(e) => { setBookedForAssistantId(e.target.value); if (e.target.value) setIsGuest(false); }}
                className={iS}
              >
                <option value="">{t("bookedFor.self")}</option>
                {assistants.map((a) => (
                  <option key={a.id} value={a.id}>{a.firstName} {a.lastName}</option>
                ))}
              </Select>
            </Field>
            <Switch
              checked={isGuest}
              onChange={(checked) => { setIsGuest(checked); if (checked) setBookedForAssistantId(""); }}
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
