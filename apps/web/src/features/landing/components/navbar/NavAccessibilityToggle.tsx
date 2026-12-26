import { useEffect, useRef, useState } from "react";
import { Popover, Accessibility } from "@tapizlabs/ui";
import { AccessibilityControls } from "../../../../shared/components/shared/AccessibilityControls";

export function NavAccessibilityToggle({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onClickOutside(e: MouseEvent) {
      if (wrapperRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div ref={wrapperRef}>
      <Popover
        align="end"
        open={open}
        trigger={
          <button
            type="button"
            aria-label={label}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
            className="site-icon-button"
          >
            <Accessibility size={16} />
          </button>
        }
      >
        <div className="w-80 p-1">
          <AccessibilityControls />
        </div>
      </Popover>
    </div>
  );
}
