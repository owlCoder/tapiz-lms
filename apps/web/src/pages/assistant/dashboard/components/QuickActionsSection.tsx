import { cloneElement, isValidElement } from "react";
import { Link } from "react-router-dom";
import { Bell } from "@tapizlabs/ui";
import type { QuickLink } from "../types";

/* Mini decorative doodle bleeding off the tile's bottom-right corner - low-alpha,
   clipped to the tile, behind the content (Android dashboard quick-action parity). */
function TileDoodle({ icon }: { icon: QuickLink["icon"] }) {
  if (!isValidElement<{ size?: number }>(icon)) return null;
  return (
    <span aria-hidden className="pointer-events-none absolute -bottom-3 -right-3 -z-10 -rotate-12 text-primary-300/10">
      {cloneElement(icon, { size: 72 })}
    </span>
  );
}

interface QuickActionsSectionProps {
  quickLinks: QuickLink[];
  notificationsLabel: string;
  notificationsMeta: string;
  onNotificationOpen: () => void;
}

export function QuickActionsSection({
  quickLinks,
  notificationsLabel,
  notificationsMeta,
  onNotificationOpen,
}: QuickActionsSectionProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <button
        type="button"
        onClick={onNotificationOpen}
        className="group relative isolate flex w-full items-center gap-3.5 overflow-hidden rounded-xl border border-border/70 bg-ink-200 p-[18px_20px] text-left shadow-sm transition-colors hover:border-primary-300/25 hover:bg-ink-300"
      >
        <TileDoodle icon={<Bell />} />
        <span className="absolute bottom-0 left-0 top-0 w-0.75 bg-primary-300 opacity-0 transition-opacity group-hover:opacity-100" />
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-primary-300/15 bg-tint-lavender text-primary-300">
          <Bell size={18} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-semibold text-txt-1">{notificationsLabel}</span>
          <span className="mt-0.5 block truncate text-[11px] font-semibold text-txt-3">
            {notificationsMeta}
          </span>
        </span>
        <span className="ml-auto text-txt-4 transition-all group-hover:translate-x-0.5 group-hover:text-primary-300">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </button>

      {quickLinks.map((action) => (
        <Link
          key={action.to}
          to={action.to}
          className="group relative isolate flex items-center gap-3.5 overflow-hidden rounded-xl border border-border/70 bg-ink-200 p-[18px_20px] shadow-sm transition-colors hover:border-primary-300/25 hover:bg-ink-300"
        >
          <TileDoodle icon={action.icon} />
          <span className="absolute bottom-0 left-0 top-0 w-0.75 bg-signal-400 opacity-0 transition-opacity group-hover:opacity-100" />
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-primary-300/15 bg-tint-lavender text-primary-300">
            {action.icon}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-sm font-semibold text-txt-1">{action.label}</span>
            <span className="mt-0.5 block truncate text-[11px] font-semibold text-txt-3">{action.meta}</span>
          </span>
          <span className="ml-auto text-txt-4 transition-all group-hover:translate-x-0.5 group-hover:text-primary-300">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </Link>
      ))}
    </div>
  );
}
