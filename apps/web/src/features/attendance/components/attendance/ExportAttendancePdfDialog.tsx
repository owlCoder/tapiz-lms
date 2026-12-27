import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Download, Pdf, Select, X } from "@tapizlabs/ui";
import { ChoiceRow } from "../../../../shared/components/ui/ChoiceRow";
import type { Session } from "../../../../shared/models/Session";
import { sessionOptionDetails } from "../../sessionOptionLabel";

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
  const choices: { id: AttendanceExportScope; label: string; hint: string }[] = [
    { id: "visible", label: t("exportDialog.scopeVisible"), hint: t("exportDialog.scopeVisibleHint", { count: visibleCount }) },
    { id: "all", label: t("exportDialog.scopeAll"), hint: t("exportDialog.scopeAllHint", { count: totalCount }) },
    { id: "session", label: t("exportDialog.scopeSession"), hint: t("exportDialog.scopeSessionHint") },
  ];

  return (
    <BaseModal
      isOpen
      onClose={onCancel}
      size="md"
      icon={<Pdf size={18} />}
      title={t("exportDialog.title")}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onCancel} disabled={loading}>{t("exportDialog.cancel")}</Button>
          <Button
            icon={<Download size={15} />}
            loading={loading}
            disabled={!canConfirm}
            onClick={() => onConfirm(scope, scope === "session" ? sessionId : null)}
          >
            {t("exportDialog.confirm")}
          </Button>
        </>
      )}
    >
      <div className="space-y-3 text-left">
        <ul role="radiogroup" aria-label={t("exportDialog.scopeLabel")} className="overflow-hidden rounded-xl border border-border">
          {choices.map((choice) => (
            <ChoiceRow key={choice.id} label={choice.label} hint={choice.hint} checked={scope === choice.id} onSelect={() => setScope(choice.id)} />
          ))}
        </ul>

        {scope === "session" && (
          <Select className="w-full" aria-label={t("exportDialog.scopeSession")} value={sessionId ?? ""} onChange={(e) => setSessionId(Number(e.target.value))}>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {t("exportDialog.sessionOption", { number: s.sessionNumber, type: t(`sessionTypes.${s.sessionType}`, { defaultValue: s.sessionType }) })} · {sessionOptionDetails(s)}
              </option>
            ))}
          </Select>
        )}
      </div>
    </BaseModal>
  );
}
