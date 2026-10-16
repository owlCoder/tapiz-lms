import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, EmptyState, SlidersHorizontal } from "@tapizlabs/ui";
import { SectionHeader } from "../../dashboard";
import type { DashboardCustomization } from "../hooks/useDashboardCustomization";
import { CustomizeDashboardPanel } from "./CustomizeDashboardPanel";

/** Renders a dashboard's sections in the user's order, skipping hidden ones, with the customize entry point. */
export function DashboardSections({ customization }: { customization: DashboardCustomization }) {
  const { t } = useTranslation("dashboard");
  const [open, setOpen] = useState(false);
  const visible = customization.orderedSections.filter((section) => !customization.isHidden(section.id));

  return (
    <>
      <div className="flex flex-col gap-8">
        <div className="-mb-4 flex justify-end">
          <Button variant="secondary" size="sm" icon={<SlidersHorizontal size={14} />} onClick={() => setOpen(true)}>
            {t("customize.open")}
          </Button>
        </div>
        {visible.map((section) => {
          const content = section.render();
          if (content === null || content === undefined || content === false) return null;
          return (
            <section key={section.id} aria-label={section.title}>
              <SectionHeader title={section.title} />
              {content}
            </section>
          );
        })}
        {visible.length === 0 ? (
          <EmptyState glyph="empty" title={t("customize.allHiddenTitle")} description={t("customize.allHidden")} />
        ) : null}
      </div>
      <CustomizeDashboardPanel isOpen={open} onClose={() => setOpen(false)} customization={customization} />
    </>
  );
}
