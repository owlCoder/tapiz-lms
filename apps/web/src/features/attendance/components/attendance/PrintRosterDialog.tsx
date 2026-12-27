import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, FieldLabel, Printer, Select, X } from "@tapizlabs/ui";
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
    <BaseModal
      isOpen
      onClose={onCancel}
      size="md"
      icon={<Printer size={18} />}
      title={t("rosterDialog.title")}
      subtitle={t("rosterDialog.hint", { count: studentCount })}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={loading}>{t("rosterDialog.cancel")}</Button>
          <Button icon={<Printer size={15} />} loading={loading} onClick={() => onConfirm(sessionId)}>{t("rosterDialog.confirm")}</Button>
        </>
      )}
    >
      <div className="text-left">
        <FieldLabel htmlFor="roster-session">{t("rosterDialog.sessionLabel")}</FieldLabel>
        <Select
          id="roster-session"
          className="w-full"
          value={sessionId ?? ""}
          onChange={(e) => setSessionId(e.target.value === "" ? null : Number(e.target.value))}
        >
          {/* Blank header lines let the sheet be printed before a session exists. */}
          <option value="">{t("rosterDialog.noSession")}</option>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {t("exportDialog.sessionOption", { number: s.sessionNumber, type: t(`sessionTypes.${s.sessionType}`, { defaultValue: s.sessionType }) })} · {sessionOptionDetails(s)}
            </option>
          ))}
        </Select>
      </div>
    </BaseModal>
  );
}
