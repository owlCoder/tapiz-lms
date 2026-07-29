// Row for sign-in history: shows where and how this account has recently been signed in.
import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { SRow } from "./shared/SRow";
import { Button, History, Laptop, WarningTriangle } from "@tapizlabs/ui";
import { useSignIns } from "../hooks/useSignIns";

type View = "row" | "manage";

export function SignInHistoryRow() {
  const { t, i18n } = useNamespace("dashboard");
  const { signIns, loading } = useSignIns();
  const [view, setView] = useState<View>("row");

  const formatDateTime = (iso: string) =>
    new Date(iso).toLocaleString(i18n.language, {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    });

  if (view === "row") {
    return (
      <SRow
        icon={<History size={16} />}
        label={t("signIns.title")}
        desc={loading ? t("signIns.loading") : t("signIns.desc")}
        onClick={() => setView("manage")}
      />
    );
  }

  return (
    <div className="rounded-xl border border-border/55 bg-ink-100/48 p-4">
      <div className="mb-3 flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-300/10 text-primary-300 ring-1 ring-inset ring-primary-300/20">
          <History size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-sm font-semibold text-txt-1">{t("signIns.title")}</div>
          <div className="mt-0.5 text-xs-plus leading-snug text-txt-3">{t("signIns.explainer")}</div>
        </div>
        <Button variant="secondary" onClick={() => setView("row")}>
          {t("signIns.done")}
        </Button>
      </div>

      {signIns.length === 0 ? (
        <p className="py-4 text-center text-xs-plus text-txt-4">
          {loading ? t("signIns.loading") : t("signIns.empty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {signIns.map((event) => (
            <li
              key={event.id}
              className="flex items-center gap-3 rounded-lg border border-border/45 bg-ink-200/40 px-3 py-2"
            >
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg ${
                  event.isNewDevice ? "bg-warn/10 text-warn" : "bg-ink-300/70 text-txt-4"
                }`}
              >
                {event.isNewDevice ? <WarningTriangle size={14} /> : <Laptop size={14} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-txt-1">
                  {event.device ?? t("signIns.unknownDevice")}
                </span>
                <span className="block text-xs text-txt-4">
                  {formatDateTime(event.createdAt)}
                  {event.ipPrefix ? ` · ${event.ipPrefix}` : ""}
                </span>
              </span>
              {event.isNewDevice ? (
                <span className="shrink-0 rounded-md bg-warn/10 px-2 py-0.5 text-2xs font-medium text-warn">
                  {t("signIns.newBadge")}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
