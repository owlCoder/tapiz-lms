import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "@tapizlabs/ui";

interface SettingsDisclosureProps {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  status?: React.ReactNode;
  danger?: boolean;
}

export function SettingsDisclosure({
  id,
  icon,
  title,
  description,
  open,
  onToggle,
  children,
  status,
  danger = false,
}: SettingsDisclosureProps) {
  const panelId = `${id}-panel`;
  const [present, setPresent] = useState(open);
  const [expanded, setExpanded] = useState(open);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (frame.current) cancelAnimationFrame(frame.current);

    if (open) {
      frame.current = requestAnimationFrame(() => {
        setPresent(true);
        frame.current = requestAnimationFrame(() => setExpanded(true));
      });
    } else {
      frame.current = requestAnimationFrame(() => setExpanded(false));
      closeTimer.current = setTimeout(() => setPresent(false), 320);
    }

    return () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [open]);

  return (
    <div className="border-b border-border/50 last:border-b-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="group flex min-h-[5.25rem] w-full items-center gap-3.5 rounded-xl px-4 py-4 text-left outline-none transition-[background-color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-ink-100/55 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-300 active:scale-[0.995] motion-reduce:transition-none"
      >
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl transition-colors duration-200 motion-reduce:transition-none ${
          danger ? "bg-warn/8 text-warn" : "bg-(--tapiz-bg-surface-muted) text-txt-2 group-hover:-translate-y-px group-hover:bg-(--tapiz-bg-surface-muted)"
        }`}>
          {icon}
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-sm font-semibold ${danger ? "text-warn" : "text-txt-1"}`}>
            {title}
          </span>
          <span className="mt-1 block text-xs-plus leading-relaxed text-txt-2">{description}</span>
        </span>
        {status ? <span className="hidden shrink-0 sm:block">{status}</span> : null}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={`shrink-0 text-txt-3 transition-[transform,color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:text-txt-2 motion-reduce:transition-none ${open ? "rotate-180 text-primary-300" : ""}`}
        />
      </button>

      <div
        id={panelId}
        aria-hidden={!open}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-280 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          {present ? (
            <div className="border-t border-border/45 bg-ink-100/35 px-4 py-5 sm:px-8 sm:py-6 lg:px-14">
              {children}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
