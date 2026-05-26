import { useNamespace } from "../../../../i18n/useNamespace";
import type { UpdateStatusCopyProps } from "./types";

export function UpdateStatusCopy({ status, isSuccess }: UpdateStatusCopyProps) {
  const { t } = useNamespace("settings");

  return (
    <>
      <div className={`kicker mb-1.5 ${isSuccess ? "text-good" : "text-primary-300"}`}>
        {isSuccess ? t("updates.tagUpToDate") : t("updates.tagChecking")}
      </div>
      <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-txt-1 mb-2">
        {isSuccess ? t("updates.upToDate") : t("updates.checkUpdates")}
      </h2>
      <p className="mx-auto mb-5 max-w-[360px] font-mono text-[11px] leading-relaxed text-txt-3">
        {status === "idle" && t("updates.descIdle")}
        {status === "checking" && t("updates.descChecking")}
        {status === "success" && t("updates.descUpToDate")}
      </p>
    </>
  );
}
