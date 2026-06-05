import { useTranslation } from "react-i18next";
import type { SaveStatus } from "../hooks";
import type { LeaseState } from "../hooks";

interface Props {
  status: SaveStatus;
  leaseState: LeaseState;
}

/** Compact status pill reflecting both lease state (read-only) and autosave state. */
export function SaveStatusIndicator({ status, leaseState }: Props) {
  const { t } = useTranslation("documents");

  let label: string;
  let color = "var(--color-txt-3)";

  if (leaseState === "error") {
    label = t("status.leaseError");
    color = "var(--color-warn, #e0a800)";
  } else if (leaseState === "denied" || leaseState === "lost") {
    label = t("status.lockedElsewhere");
    color = "var(--color-warn, #e0a800)";
  } else if (status === "conflict") {
    label = t("status.lockedElsewhere");
    color = "var(--color-warn, #e0a800)";
  } else if (status === "saving") {
    label = t("status.saving");
  } else if (status === "dirty") {
    label = t("status.unsaved");
  } else {
    label = t("status.saved");
    color = "var(--color-primary-300)";
  }

  return (
    <span className="text-xs font-medium" style={{ color }}>
      {label}
    </span>
  );
}
