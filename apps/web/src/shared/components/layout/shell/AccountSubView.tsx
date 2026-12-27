import type { ReactNode } from "react";
import { ChevronLeft } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { AccountRow } from "./AccountRow";

/** A second page of the popup, with the way back on top. */
export function AccountSubView({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  const { t } = useNamespace("common");
  return (
    <>
      <div className="app-account-section">
        <AccountRow autoFocus icon={<ChevronLeft size={16} />} label={title} end={<span className="sr-only">{t("common.back")}</span>} className="font-bold!" onClick={onBack} />
      </div>
      <div className="app-account-section">{children}</div>
    </>
  );
}
