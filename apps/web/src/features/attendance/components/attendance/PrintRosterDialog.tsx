import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, InfoBanner, Select, SidePanel } from "@tapizlabs/ui";
import { Printer, X } from "@tapizlabs/ui";
import type { Session } from "../../../../shared/models/Session";
import { sessionOptionDetails } from "../../sessionOptionLabel";

interface Props {
  sessions: Session[];
  studentCount: number;
  loading: boolean;
  onConfirm: (sessionId: number | null) => void;
  onCancel: () => void;
}

/**
 * Prints a blank sign-in sheet for a session.
 *
 * Separate from `ExportAttendancePdfDialog` because the two answer opposite questions: that one
 * exports what was recorded, this one produces an empty form to record *on* when QR scanning is
 * not an option. Picking a session is optional so a sheet can be printed ahead of a session that
 * has not been created yet.
 */
export function PrintRosterDialog({ sessions, studentCount, loading, onConfirm, onCancel }: Props) {
  const { t } = useTranslation("attendance");
  const [sessionId, setSessionId] = useState<number | null>(sessions[0]?.id ?? null);

  return (
    <SidePanel
      isOpen
      onClose={onCancel}
      title={t("rosterDialog.title")}
      icon={<Printer size={18} className="text-txt-3" />}
      closeLabel={t("rosterDialog.cancel")}
      footer={
        <div className="flex gap-2">
          <Button
            fullWidth
            icon={<Printer size={14} />}
            loading={loading}
            onClick={() => onConfirm(sessionId)}
          >
            {t("rosterDialog.confirm")}
          </Button>
          <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={onCancel} disabled={loading}>
            {t("rosterDialog.cancel")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <InfoBanner text={t("rosterDialog.hint", { count: studentCount })} />

        <label className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold text-txt-3">{t("rosterDialog.sessionLabel")}</span>
          <Select
            value={sessionId ?? ""}
            onChange={(e) => setSessionId(e.target.value === "" ? null : Number(e.target.value))}
            className="rounded-sm w-full border border-border-hi bg-ink-400 px-3 py-2 text-sm text-txt-1 outline-none"
          >
            {/* Blank header lines let the sheet be printed before a session exists. */}
            <option value="">{t("rosterDialog.noSession")}</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {t("exportDialog.sessionOption", { number: s.sessionNumber, type: s.sessionType })} · {sessionOptionDetails(s)}
              </option>
            ))}
          </Select>
        </label>
      </div>
    </SidePanel>
  );
}
