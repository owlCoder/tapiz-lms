import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Select } from "@tapizlabs/ui";
import { SidePanel } from "@tapizlabs/ui";
import { Pdf, X, Download } from "@tapizlabs/ui";
import type { Session } from "../../../../shared/models/Session";
import { sessionOptionDetails } from "../../sessionOptionLabel";

const scopeCardCls = (active: boolean) =>
  `flex cursor-pointer select-none items-start gap-2.5 border px-3 py-2.5 ${
    active ? "border-(--tapiz-selected-border) bg-(--tapiz-selected-soft)" : "border-transparent"
  }`;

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

  return (
    <SidePanel
      isOpen
      onClose={onCancel}
      title={t("exportDialog.title")}
      icon={<Pdf size={18} className="text-txt-3" />}
      closeLabel={t("exportDialog.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Download size={14} />}
            loading={loading}
            disabled={!canConfirm}
            onClick={() => onConfirm(scope, scope === "session" ? sessionId : null)}
          >
            {t("exportDialog.confirm")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onCancel} disabled={loading}>
            {t("exportDialog.cancel")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold text-txt-3">
          {t("exportDialog.scopeLabel")}
        </p>

        <label className={scopeCardCls(scope === "visible")}>
          <input type="radio" name="scope" value="visible" checked={scope === "visible"} onChange={() => setScope("visible")} className="accent-primary-400 mt-0.5 shrink-0" />
          <span>
            <span className="block text-sm font-medium text-txt-1">{t("exportDialog.scopeVisible")}</span>
            <span className="mt-0.5 block text-xs text-txt-4">{t("exportDialog.scopeVisibleHint", { count: visibleCount })}</span>
          </span>
        </label>

        <label className={scopeCardCls(scope === "all")}>
          <input type="radio" name="scope" value="all" checked={scope === "all"} onChange={() => setScope("all")} className="accent-primary-400 mt-0.5 shrink-0" />
          <span>
            <span className="block text-sm font-medium text-txt-1">{t("exportDialog.scopeAll")}</span>
            <span className="mt-0.5 block text-xs text-txt-4">{t("exportDialog.scopeAllHint", { count: totalCount })}</span>
          </span>
        </label>

        <label className={scopeCardCls(scope === "session")}>
          <input type="radio" name="scope" value="session" checked={scope === "session"} onChange={() => setScope("session")} className="accent-primary-400 mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-txt-1">{t("exportDialog.scopeSession")}</span>
            <span className="mt-0.5 block text-xs text-txt-4">{t("exportDialog.scopeSessionHint")}</span>
          </span>
        </label>

        {scope === "session" && (
          <Select
            value={sessionId ?? ""}
            onChange={(e) => setSessionId(Number(e.target.value))}
            className="rounded-sm w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {t("exportDialog.sessionOption", { number: s.sessionNumber, type: s.sessionType })} · {sessionOptionDetails(s)}
              </option>
            ))}
          </Select>
        )}
      </div>
    </SidePanel>
  );
}

