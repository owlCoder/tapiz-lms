import { useTranslation } from "react-i18next";
import type { ResourceBookingDto, ResourceDto } from "@tapizlabs/sdk/resource-booking";
import { Button } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import { LIST_ROW_CLASSNAME } from "../../../shared/components/ui/listRowStyles";
import { dateLocale } from "../../../utils/date";

interface BookingCardProps {
  booking:  ResourceBookingDto;
  resource: ResourceDto | undefined;
  index:    number;
  onCancel: () => void;
}

export function BookingCard({ booking, resource, index, onCancel }: BookingCardProps) {
  const { t } = useTranslation("resourceBooking");
  const locale = dateLocale();

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, {
      weekday: "short",
      month:   "short",
      day:     "numeric",
      hour:    "2-digit",
      minute:  "2-digit",
    });

  const endTime = new Date(booking.endTime).toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`${LIST_ROW_CLASSNAME} min-h-40`}>
      <Icon.Monitor aria-hidden="true" className="pointer-events-none absolute -bottom-10 -right-8 h-32 w-32 rotate-12 text-primary-300 opacity-[0.045]" />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary-300/15 bg-primary-300/8">
          <span className="text-xs font-semibold text-primary-300">
            R{String(index).padStart(2, "0")}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="text-base font-semibold text-txt-1">
                {resource?.name ?? `#${booking.resourceId}`}
              </p>
              <p className="mt-1 text-sm text-txt-3">
                {formatTime(booking.startTime)} - {endTime}
              </p>

              {(resource || booking.purpose) && (
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-txt-4">
                  {resource && (
                    <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                      <Icon.Monitor size={11} className="shrink-0 text-primary-300" />
                      <span>{t(`type.${resource.type}`)}</span>
                    </span>
                  )}
                  {booking.purpose && (
                    <span className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-border/50 bg-ink-300/35 px-3 py-2">
                      <Icon.Info size={11} className="shrink-0 text-primary-300" />
                      <span>{booking.purpose}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2 self-start">
              <Button type="button" variant="ghost" size="xs" icon={<Icon.Trash size={13} />} onClick={onCancel}>
                {t("booking.cancelBooking")}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
