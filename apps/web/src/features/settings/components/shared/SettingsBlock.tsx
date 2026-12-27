import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "@tapizlabs/ui";
import { useMediaQuery } from "../../../../shared/hooks/useMediaQuery";

interface SettingsBlockProps {
  icon: ReactNode;
  title: string;
  /** Anchor of the page's help tour. */
  help?: string;
  children: ReactNode;
}

/**
 * One group of settings. Beside each other on a wide screen; on a phone each group folds to its
 * title, so the whole page is seen at once and a group opens in place.
 */
export function SettingsBlock({ icon, title, help, children }: SettingsBlockProps) {
  const phone = useMediaQuery("(max-width: 767px)");
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const shown = !phone || open;
  const heading = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--tapiz-accent-soft) text-txt-1" aria-hidden="true">{icon}</span>
      <span className="min-w-0 flex-1 truncate text-left text-sm font-bold text-txt-1">{title}</span>
    </>
  );

  return (
    <section data-help={help} className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) shadow-(--tapiz-card-shadow)">
      <h2>
        {phone ? (
          <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((value) => !value)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4">
            {heading}
            <ChevronDown size={16} aria-hidden="true" className={`shrink-0 text-txt-3 ${open ? "rotate-180" : ""}`} />
          </button>
        ) : <span className="flex min-h-14 items-center gap-3 px-4">{heading}</span>}
      </h2>
      {shown ? <div id={bodyId} className="border-t border-(--tapiz-card-border) px-4">{children}</div> : null}
    </section>
  );
}
