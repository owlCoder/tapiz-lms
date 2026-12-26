import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, SlidersHorizontal } from "@tapizlabs/ui";
import { SectionHeader } from "../../dashboard";
import type { DashboardCustomization } from "../hooks/useDashboardCustomization";
import { CustomizeDashboardPanel } from "./CustomizeDashboardPanel";

interface DashboardSectionsProps {
  customization: DashboardCustomization;
  /**
   * A page that draws its own header receives the button that opens customization. Its sections are
   * cards with their own titles, so no section heading is added.
   */
  header?: (customizeButton: ReactNode) => ReactNode;
}

/** Renders a dashboard's sections in the user's order, skipping hidden ones, with the customize entry point. */
export function DashboardSections({ customization, header }: DashboardSectionsProps) {
  const { t } = useTranslation("dashboard");
  const [open, setOpen] = useState(false);
  const visible = customization.orderedSections.filter((section) => !customization.isHidden(section.id));
  const rendered = visible
    .map((section) => ({ section, content: section.render() }))
    .filter(({ content }) => content !== null && content !== undefined && content !== false);
  const customizeButton = (
    <Button variant="secondary" size="sm" icon={<SlidersHorizontal size={14} />} onClick={() => setOpen(true)}>
      {t("customize.open")}
    </Button>
  );

  return (
    <>
      <div className={`flex flex-col ${header ? "gap-3.5" : "gap-6"}`}>
        {header ? header(customizeButton) : null}
        {/* Without a header of its own, the button sits beside the first section's title. */}
        {!header && rendered.length === 0 ? <div className="flex justify-end">{customizeButton}</div> : null}
        {rendered.map(({ section, content }, index) => (
          <section key={section.id} aria-label={section.title}>
            {header ? null : <SectionHeader title={section.title} action={index === 0 ? customizeButton : undefined} />}
            {content}
          </section>
        ))}
        {visible.length === 0 ? (
          <EmptyState glyph="empty" title={t("customize.allHiddenTitle")} description={t("customize.allHidden")} />
        ) : null}
      </div>
      <CustomizeDashboardPanel isOpen={open} onClose={() => setOpen(false)} customization={customization} />
    </>
  );
}
