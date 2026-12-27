import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Button, Calendar, Check } from "@tapizlabs/ui";
import { dateLocale } from "../../../../utils/date";
import { CalendarMonth } from "./CalendarMonth";
import { TimeEntry } from "./TimeEntry";
import { formatDateValue, parseDateValue, type DateFieldMode, type DateParts } from "./dateValue";
import { useAnchoredPanel } from "./useAnchoredPanel";

interface DateTimeFieldProps {
  /** `YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`; empty when nothing is picked. */
  value: string;
  onChange: (value: string) => void;
  /** Called when the picker closes. */
  onDone?: () => void;
  mode?: DateFieldMode;
  /** The time a freshly picked day gets. */
  defaultTime?: string;
  min?: string;
  id?: string;
  required?: boolean;
  invalid?: boolean;
  className?: string;
  "aria-label"?: string;
}

/** Date (and time) field in the design system's own shape, in place of the browser's control. */
export function DateTimeField({
  value, onChange, onDone, mode = "datetime", defaultTime = "08:00", min, id, required, invalid, className = "", "aria-label": ariaLabel,
}: DateTimeFieldProps) {
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const style = useAnchoredPanel(open, triggerRef, panelRef);
  const parts = parseDateValue(value);
  const [fallbackHour, fallbackMinute] = defaultTime.split(":").map(Number);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) onDone?.();
    wasOpen.current = open;
  }, [open, onDone]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  // The panel lives at the end of <body>, so keyboard users are taken into it.
  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      const panel = panelRef.current;
      const day = panel?.querySelector<HTMLElement>('[aria-pressed="true"]')
        ?? panel?.querySelector<HTMLElement>('[aria-current="date"]')
        ?? panel?.querySelector<HTMLElement>("button:not([disabled])");
      day?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const emit = (next: DateParts) => onChange(formatDateValue(next, mode));

  const text = parts
    ? new Date(parts.year, parts.month, parts.day, parts.hour, parts.minute).toLocaleString(dateLocale(), {
        day: "numeric",
        month: "short",
        year: "numeric",
        ...(mode === "datetime" ? { hour: "2-digit", minute: "2-digit" } : {}),
      })
    : t(mode === "date" ? "datePicker.placeholderDate" : "datePicker.placeholderDateTime");

  return (
    <div className={`relative ${className}`} onKeyDown={(event) => {
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "Tab") {
        const stops = Array.from(panelRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input") ?? []);
        const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
        if (document.activeElement !== edge) return;
        event.preventDefault();
        (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
      }
    }}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        data-value={value}
        onClick={() => setOpen((current) => !current)}
        className={`input-field flex w-full items-center gap-2 text-left ${invalid ? "border-warn" : ""}`}
      >
        <Calendar size={16} className="shrink-0 text-txt-3" aria-hidden="true" />
        <span className={`min-w-0 flex-1 truncate ${parts ? "tabular-nums" : "text-txt-4"}`}>{text}</span>
      </button>
      {required ? (
        // Keeps the browser's own "fill in this field" check on submit.
        <input tabIndex={-1} aria-hidden="true" required value={value} onChange={() => {}} className="pointer-events-none absolute bottom-0 left-1/2 h-px w-px opacity-0" />
      ) : null}
      {open ? createPortal(
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label={ariaLabel ?? t("datePicker.placeholderDate")}
          style={style}
          className="fixed z-[9999] flex w-72 flex-col gap-3 overflow-y-auto rounded-xl border border-border bg-(--tapiz-bg-surface) p-3 shadow-2xl"
        >
          <CalendarMonth
            selected={parts}
            minDay={min?.slice(0, 10)}
            onPick={(year, month, day) => {
              emit({ year, month, day, hour: parts?.hour ?? fallbackHour, minute: parts?.minute ?? fallbackMinute });
              if (mode === "date") close();
            }}
          />
          {mode === "datetime" && parts ? (
            <TimeEntry hour={parts.hour} minute={parts.minute} onChange={(hour, minute) => emit({ ...parts, hour, minute })} />
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <Button type="button" size="sm" variant="ghost" disabled={!parts} onClick={() => { onChange(""); close(); }}>
              {t("datePicker.clear")}
            </Button>
            <Button type="button" size="sm" variant="primary" icon={<Check size={14} />} onClick={close}>
              {t("datePicker.done")}
            </Button>
          </div>
        </div>,
        document.body,
      ) : null}
    </div>
  );
}
