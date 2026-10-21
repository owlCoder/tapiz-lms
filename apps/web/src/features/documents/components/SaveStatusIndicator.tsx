import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SaveStatus } from "../hooks";
import type { LeaseState } from "../hooks";

interface Props {
  status: SaveStatus;
  leaseState: LeaseState;
  /** Specific read-only reason (names the lease holder when known); overrides the generic label. */
  reason?: string | null;
}

/** Compact status pill reflecting both lease state (read-only) and autosave state. */
export function SaveStatusIndicator({ status, leaseState, reason }: Props) {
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

  /*
   * A concrete reason ("someone else is editing") always wins over the generic transport error,
   * which is only meaningful when nothing more specific is known.
   *
   * Someone else holding the lease is a normal state of a shared document, not a failure, so it uses
   * the accent colour rather than the warning one - the document is intact and the editor will pick
   * the lease up on its own. `warn` stays reserved for `error`, where something is genuinely wrong
   * and the user may need to act.
   */
  if (leaseState === "denied" || leaseState === "lost" || status === "conflict" || status === "outdated") {
    label = reason ?? t("status.lockedElsewhere");
    colorClass = "text-primary-300";
  } else if (leaseState === "error") {
    label = reason ?? t("status.leaseError");
    colorClass = "text-warn";
  } else if (status === "saving") {
    label = t("status.saving");
  } else if (status === "dirty") {
    label = t("status.unsaved");
  } else {
    if (savedFadePhase === "hidden") return null;
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-lg bg-(--tapiz-bg-surface-muted) px-2 py-1 text-2xs font-semibold text-txt-2"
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
    <span className={`inline-flex items-center gap-1.5 rounded-lg bg-ink-200/75 px-2 py-1 text-2xs font-semibold ${colorClass}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
