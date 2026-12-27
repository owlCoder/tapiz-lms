import { Check, RefreshCw, Spinner, WarningTriangle } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import type { BotCheckStatus } from "./useBotCheck";

/** The state of the proof of work, in place of an "I'm not a robot" checkbox. */
export function BotCheck({ status, onRetry }: { status: BotCheckStatus; onRetry: () => void }) {
  const { t } = useNamespace("auth");
  if (status === "off") return null;
  return (
    <button
      type="button"
      onClick={onRetry}
      disabled={status !== "failed"}
      data-status={status}
      className="flex w-full items-center gap-3 rounded-(--tapiz-radius-control) border border-border bg-ink-200 px-3 py-2.5 text-left enabled:cursor-pointer enabled:hover:border-txt-1"
    >
      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${status === "done" ? "bg-(--tapiz-accent) text-(--tapiz-on-accent)" : "bg-ink-300 text-txt-3"}`}>
        {status === "working" && <Spinner />}
        {status === "done" && <Check size={18} />}
        {status === "failed" && <RefreshCw size={16} />}
        {status === "insecure" && <WarningTriangle size={16} />}
      </span>
      <span className="min-w-0" aria-live="polite">
        <span className="block text-sm font-semibold text-txt-1">{t("botCheck.title")}</span>
        <span className="block text-xs text-txt-3">{t(`botCheck.${status}`)}</span>
      </span>
    </button>
  );
}
