import { useEffect, useRef, useState } from "react";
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
  const [savedFadePhase, setSavedFadePhase] = useState<"visible" | "fading" | "hidden">("hidden");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    if (status !== "saved") return;
    setSavedFadePhase("visible"); // eslint-disable-line react-hooks/set-state-in-effect
    timers.current = [
      setTimeout(() => setSavedFadePhase("fading"), 2500),
      setTimeout(() => setSavedFadePhase("hidden"), 2900),
    ];
    return () => { timers.current.forEach(clearTimeout); };
  }, [status]);

  let label: string;
  let colorClass = "text-txt-3";

  if (leaseState === "error") {
    label = t("status.leaseError");
    colorClass = "text-warn";
  } else if (leaseState === "denied" || leaseState === "lost") {
    label = t("status.lockedElsewhere");
    colorClass = "text-warn";
  } else if (status === "conflict") {
    label = t("status.lockedElsewhere");
    colorClass = "text-warn";
  } else if (status === "saving") {
    label = t("status.saving");
  } else if (status === "dirty") {
    label = t("status.unsaved");
  } else {
    if (savedFadePhase === "hidden") return null;
    return (
      <span
        className="text-xs font-medium text-primary-300"
        style={{
          opacity: savedFadePhase === "fading" ? 0 : 1,
          transition: savedFadePhase === "fading" ? "opacity 0.4s ease" : "none",
        }}
      >
        {t("status.saved")}
      </span>
    );
  }

  return (
    <span className={`text-xs font-medium ${colorClass}`}>
      {label}
    </span>
  );
}
