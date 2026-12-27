import { useState } from "react";
import { BaseModal, Button, CheckSquare, InfoBanner, Select, Trash, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import type { Session } from "../../../../shared/models/Session";
import { sessionOptionDetails } from "../../sessionOptionLabel";
import type { MatrixRow, Term } from "./matrixModel";

interface CellDialogProps {
  row: MatrixRow;
  term: Term;
  /** The session a manual entry goes to unless another is chosen. */
  defaultSession: Session;
  onAdd: (studentId: number, sessionId: number) => Promise<void>;
  onDelete: (attendanceId: number, sessionId: number) => Promise<void>;
  onClose: () => void;
}

/** One student at one term: what is recorded, and the one change that can be made. */
export function CellDialog({ row, term, defaultSession, onAdd, onDelete, onClose }: CellDialogProps) {
  const { t } = useNamespace("attendance");
  const [sessionId, setSessionId] = useState(defaultSession.id);
  const [busy, setBusy] = useState(false);
  const mark = row.marks.get(term.key);
  const name = `${row.student.firstName} ${row.student.lastName}`;
  const type = t(`sessionTypes.${term.type}`, { defaultValue: term.type });

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); onClose(); }
    finally { setBusy(false); }
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="sm"
      title={name}
      subtitle={`${type} #${term.number} · ${new Date(term.date).toLocaleDateString(dateLocale())}`}
      icon={<CheckSquare size={18} />}
      footer={<>
        <Button variant="secondary" icon={<X size={14} />} onClick={onClose} disabled={busy}>{t("checkIn.cancel")}</Button>
        {mark === undefined && (
          <Button variant="primary" icon={<CheckSquare size={15} />} loading={busy} onClick={() => { void run(() => onAdd(row.student.id, sessionId)); }}>{t("matrix.record")}</Button>
        )}
        {mark !== undefined && mark !== "pending" && (
          <Button variant="outline-danger" icon={<Trash size={15} />} loading={busy} onClick={() => { void run(() => onDelete(mark.id, mark.session.id)); }}>{t("matrix.remove")}</Button>
        )}
      </>}
    >
      {mark === "pending" ? <InfoBanner variant="info" text={t("panel.pendingTitle")} />
        : mark !== undefined ? (
          <p className="text-sm text-txt-2">{t("matrix.recordedAt", { when: new Date(mark.recordedAt).toLocaleString(dateLocale(), { dateStyle: "medium", timeStyle: "short" }) })}</p>
        ) : term.sessions.length > 1 ? (
          <label className="block">
            <span className="label">{t("panel.targetLabel")}</span>
            <Select value={sessionId} onChange={(event) => setSessionId(Number(event.target.value))}>
              {term.sessions.map((session) => <option key={session.id} value={session.id}>{sessionOptionDetails(session)}</option>)}
            </Select>
          </label>
        ) : <p className="text-sm text-txt-2">{t("matrix.absentHint")}</p>}
    </BaseModal>
  );
}
