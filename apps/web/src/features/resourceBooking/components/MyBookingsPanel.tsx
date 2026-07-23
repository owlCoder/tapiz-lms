import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useBookableResources, useCancelResourceBooking, useMyResourceBookings } from "../hooks/useResourceBooking";
import { useToast } from "../../../shared/hooks/useToast";
import { BookingCard } from "./BookingCard";
import { BookingForm } from "./BookingForm";
import { ConfirmDialog, EmptyState, Skeleton, Surface } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { ResourceBookingDto } from "@tapizlabs/sdk/resource-booking";

interface MyBookingsPanelProps {
  createOpen?: boolean;
  onCreateOpenChange?: (open: boolean) => void;
}

export function MyBookingsPanel({ createOpen, onCreateOpenChange }: MyBookingsPanelProps = {}) {
  const { t } = useTranslation("resourceBooking");
  const { showToast } = useToast();

  const [internalShowForm, setInternalShowForm] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState<ResourceBookingDto | null>(null);
  const showForm = createOpen ?? internalShowForm;
  const setShowForm = onCreateOpenChange ?? setInternalShowForm;

  const { data: bookings = [], isLoading } = useMyResourceBookings();
  const { data: resources = []          } = useBookableResources();
  const { mutate: cancelBooking, isPending: cancelling } = useCancelResourceBooking();

  const resourceById = new Map(resources.map((r) => [r.id, r]));

  const handleCancelConfirm = () => {
    if (!confirmCancel) return;
    cancelBooking(confirmCancel.id, {
      onSuccess: () => {
        showToast(t("booking.cancelSuccess"), true);
        setConfirmCancel(null);
      },
      onError: () => {
        showToast(t("booking.cancelError"), false);
        setConfirmCancel(null);
      },
    });
  };

  return (
    <div className="space-y-5">
      <BookingForm
        isOpen={showForm}
        onDone={(ok) => {
          setShowForm(false);
          if (ok) showToast(t("booking.createSuccess"), true);
        }}
      />

      <Surface padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-txt-2">
          <Icon.Calendar size={14} className="text-primary-300" />
          {t("booking.myBookings")}
        </div>
        <span className="rounded-full bg-primary-300/8 px-2 py-0.5 text-xs font-semibold text-primary-300">{bookings.length}</span>
      </Surface>

      {isLoading && (
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Surface key={i} padding="md" className="space-y-3">
              <div className="flex items-start gap-3">
                <Skeleton className="h-9 w-9 shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
              </div>
            </Surface>
          ))}
        </div>
      )}

      {!isLoading && bookings.length === 0 && !showForm && (
        <Surface padding="none" className="overflow-hidden">
          <EmptyState icon={<Icon.Monitor size={22} />} message={t("booking.empty")} />
        </Surface>
      )}

      <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
        {bookings.map((booking, index) => (
          <BookingCard
            key={booking.id}
            booking={booking}
            resource={resourceById.get(booking.resourceId)}
            index={index + 1}
            onCancel={() => setConfirmCancel(booking)}
          />
        ))}
      </div>

      {confirmCancel && (
        <ConfirmDialog
          title={t("booking.cancelTitle")}
          description={t("booking.cancelDescription")}
          confirmLabel={t("booking.cancelConfirm")}
          danger
          icon={<Icon.Trash size={16} />}
          loading={cancelling}
          onConfirm={handleCancelConfirm}
          onCancel={() => setConfirmCancel(null)}
        />
      )}
    </div>
  );
}
