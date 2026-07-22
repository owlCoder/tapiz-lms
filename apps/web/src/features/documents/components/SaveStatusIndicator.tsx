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
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary-300/8 px-2 py-1 text-[11px] font-semibold text-primary-300"
        style={{
          opacity: savedFadePhase === "fading" ? 0 : 1,
          transition: savedFadePhase === "fading" ? "opacity 0.4s ease" : "none",
        }}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-current" />
        {t("status.saved")}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg bg-ink-200/75 px-2 py-1 text-[11px] font-semibold ${colorClass}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
