import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Button } from "../../../../shared/components/ui/forms/Button";
import { Pdf, X, Download } from "../../../../shared/components/icons";
import type { Session } from "../../../../shared/models/Session";

export type AttendanceExportScope = "visible" | "all" | "session";

interface Props {
  sessions: Session[];
  visibleCount: number;
  totalCount: number;
  loading: boolean;
  onConfirm: (scope: AttendanceExportScope, sessionId: number | null) => void;
  onCancel: () => void;
}

export function ExportAttendancePdfDialog({ sessions, visibleCount, totalCount, loading, onConfirm, onCancel }: Props) {
  const { t } = useTranslation("attendance");
  const [scope, setScope] = useState<AttendanceExportScope>("visible");
  const [sessionId, setSessionId] = useState<number | null>(sessions[0]?.id ?? null);

  const canConfirm = scope !== "session" || sessionId !== null;

  return createPortal(
    <div
      className="fixed inset-0 z-300 flex items-center justify-center px-4"
      style={{ background: "rgba(5,6,8,0.4)", backdropFilter: "blur(8px)" }}
      onClick={onCancel}
    >
      <div
        className="relative w-full max-w-sm"
        style={{
          background: "var(--color-ink-200)",
          border: "1px solid var(--color-border-hi)",
          borderTop: "2px solid var(--color-primary-300)",
          animation: "var(--animate-scale-in)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-9 h-9 shrink-0"
              style={{
                background: "rgba(94,231,255,0.08)",
                border: "1px solid rgba(94,231,255,0.15)",
                color: "var(--color-primary-300)",
              }}
            >
              <Pdf size={16} />
            </div>
            <p className="text-sm font-semibold" style={{ color: "var(--color-txt-1)" }}>
              {t("exportDialog.title")}
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-txt-3)" }}>
              {t("exportDialog.scopeLabel")}
            </p>

            {/* Visible */}
            <label className="flex items-start gap-2.5 cursor-pointer select-none px-3 py-2.5" style={{ background: scope === "visible" ? "rgba(94,231,255,0.05)" : "transparent", border: "1px solid", borderColor: scope === "visible" ? "rgba(94,231,255,0.2)" : "transparent" }}>
              <input type="radio" name="scope" value="visible" checked={scope === "visible"} onChange={() => setScope("visible")} className="accent-primary-400 mt-0.5 shrink-0" />
              <span>
                <span className="block text-sm font-medium" style={{ color: "var(--color-txt-1)" }}>{t("exportDialog.scopeVisible")}</span>
                <span className="block text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>{t("exportDialog.scopeVisibleHint", { count: visibleCount })}</span>
              </span>
            </label>

            {/* All */}
            <label className="flex items-start gap-2.5 cursor-pointer select-none px-3 py-2.5" style={{ background: scope === "all" ? "rgba(94,231,255,0.05)" : "transparent", border: "1px solid", borderColor: scope === "all" ? "rgba(94,231,255,0.2)" : "transparent" }}>
              <input type="radio" name="scope" value="all" checked={scope === "all"} onChange={() => setScope("all")} className="accent-primary-400 mt-0.5 shrink-0" />
              <span>
                <span className="block text-sm font-medium" style={{ color: "var(--color-txt-1)" }}>{t("exportDialog.scopeAll")}</span>
                <span className="block text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>{t("exportDialog.scopeAllHint", { count: totalCount })}</span>
              </span>
            </label>

            {/* By session */}
            <label className="flex items-start gap-2.5 cursor-pointer select-none px-3 py-2.5" style={{ background: scope === "session" ? "rgba(94,231,255,0.05)" : "transparent", border: "1px solid", borderColor: scope === "session" ? "rgba(94,231,255,0.2)" : "transparent" }}>
              <input type="radio" name="scope" value="session" checked={scope === "session"} onChange={() => setScope("session")} className="accent-primary-400 mt-0.5 shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-medium" style={{ color: "var(--color-txt-1)" }}>{t("exportDialog.scopeSession")}</span>
                <span className="block text-xs mt-0.5" style={{ color: "var(--color-txt-4)" }}>{t("exportDialog.scopeSessionHint")}</span>
              </span>
            </label>

            {scope === "session" && (
              <select
                value={sessionId ?? ""}
                onChange={(e) => setSessionId(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm outline-none"
                style={{ background: "var(--color-ink-400)", border: "1px solid var(--color-border-hi)", color: "var(--color-txt-1)" }}
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {t("exportDialog.sessionOption", { number: s.sessionNumber, type: s.sessionType })}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" size="sm" icon={<X size={13} />} onClick={onCancel} disabled={loading}>
              {t("exportDialog.cancel")}
            </Button>
            <Button
              size="sm"
              icon={<Download size={13} />}
              loading={loading}
              disabled={!canConfirm}
              onClick={() => onConfirm(scope, scope === "session" ? sessionId : null)}
            >
              {t("exportDialog.confirm")}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
