import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState, Wrench } from "@tapizlabs/ui";

interface FeatureUnavailablePageProps {
  /** Feature name, already translated, shown in the heading. */
  title: string;
  icon?: ReactNode;
}

/**
 * Stand-in for a route whose feature is visible in the product but temporarily
 * switched off while it is being reworked. Nav entries for these routes are
 * rendered non-navigable, so this is only reached by typing the URL directly.
 */
export function FeatureUnavailablePage({ title, icon }: FeatureUnavailablePageProps) {
  const { t } = useTranslation("misc");

  return (
    <div className="p-4 sm:p-6">
      <EmptyState glyph="empty"
        size="large"
        icon={icon ?? <Wrench size={24} />}
        title={title}
        message={t("featureUnavailable.message")}
      />
    </div>
  );
}
