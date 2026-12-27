import { useState } from "react";
import { BaseModal, Button, Calendar, CheckSquare, ConfirmDialog, EmptyState, Printer, Select, Trash, Users } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { dateLocale } from "../../../../utils/date";
import type { Session } from "../../../../shared/models/Session";
import { sessionOptionDetails } from "../../sessionOptionLabel";
import { useSessionBuffer } from "../../hooks/useAttendanceQueries";
import { MissingRow } from "./MissingRow";
import { SessionBufferStatus } from "./SessionBufferStatus";
import type { MatrixRow, Term } from "./matrixModel";
import { TermComparison } from "./TermComparison";

interface TermDialogProps {
  term: Term;
  terms: Term[];
  rows: MatrixRow[];
  defaultSession: Session;
  onAddMany: (studentIds: number[], sessionId: number) => Promise<void>;
  onDeleteSession: (sessionId: number) => Promise<void>;
  onPrintRoster: (sessionId: number) => void;
  onClose: () => void;
}

/** One term: record several who are missing, compare it with another, print its sheet or delete it. */
export function TermDialog({ term, terms, rows, defaultSession, onAddMany, onDeleteSession, onPrintRoster, onClose }: TermDialogProps) {
  const { t } = useNamespace("attendance");
  const [sessionId, setSessionId] = useState(defaultSession.id);
  const [chosen, setChosen] = useState<number[]>([]);
  const [otherKey, setOtherKey] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const buffer = useSessionBuffer(sessionId);
  const session = term.sessions.find((entry) => entry.id === sessionId) ?? defaultSession;
  const missing = rows.filter((row) => !row.marks.has(term.key));
  const other = terms.find((entry) => entry.key === otherKey) ?? null;
  const label = (entry: Term) => `${t(`sessionTypes.${entry.type}`, { defaultValue: entry.type })} #${entry.number}`;
  const picked = chosen.filter((id) => missing.some((row) => row.student.id === id));

  const toggle = (id: number) => setChosen((current) => current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try { await action(); }
    finally { setBusy(false); }
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      size="lg"
      title={label(term)}
      subtitle={`${new Date(term.date).toLocaleDateString(dateLocale(), { weekday: "long", day: "numeric", month: "long" })} · ${t("matrix.presentOf", { present: term.present, total: rows.length })}`}
      icon={<Calendar size={18} />}
      footer={<>
        <Button variant="outline-danger" icon={<Trash size={15} />} onClick={() => setConfirmDelete(true)} disabled={busy}>{t("matrix.deleteTerm")}</Button>
        <Button variant="secondary" icon={<Printer size={15} />} onClick={() => onPrintRoster(session.id)}>{t("matrix.printSheet")}</Button>
        <Button variant="primary" icon={<CheckSquare size={15} />} disabled={picked.length === 0} loading={busy} onClick={() => { void run(async () => { await onAddMany(picked, session.id); setChosen([]); }); }}>
          {t("matrix.recordMany", { count: picked.length })}
        </Button>
      </>}
    >
      <div className="space-y-4">
        {term.sessions.length > 1 && (
          <label className="block">
            <span className="label">{t("panel.targetLabel")}</span>
            <Select value={session.id} onChange={(event) => setSessionId(Number(event.target.value))}>
              {term.sessions.map((entry) => <option key={entry.id} value={entry.id}>{sessionOptionDetails(entry)}</option>)}
            </Select>
          </label>
        )}
        {buffer.data && <SessionBufferStatus status={buffer.data} />}

        <section>
          <div className="mb-1 flex items-center justify-between gap-3">
            <h4 className="label">{t("panel.absentHeader", { count: missing.length })}</h4>
            {missing.length > 0 && (
              <Button variant="ghost" size="sm" icon={<Users size={14} />} onClick={() => setChosen(picked.length === missing.length ? [] : missing.map((row) => row.student.id))}>
                {t(picked.length === missing.length ? "matrix.clear" : "matrix.chooseAll")}
              </Button>
            )}
          </div>
          {missing.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Users />} title={t("panel.allPresent")} />
          ) : (
            <ul className="max-h-56 overflow-y-auto rounded-xl border border-(--tapiz-card-border)">
              {missing.map((row) => (
                <MissingRow key={row.student.id} checked={picked.includes(row.student.id)} onToggle={() => toggle(row.student.id)} name={`${row.student.lastName} ${row.student.firstName}`} index={`${row.student.smer} ${row.student.indexNumber}/${row.student.enrollmentYear}`} />
              ))}
            </ul>
          )}
        </section>

        {terms.length > 1 && (
          <section className="space-y-2">
            <label className="block">
              <span className="label">{t("matrix.compareWith")}</span>
              <Select value={otherKey} onChange={(event) => setOtherKey(event.target.value)}>
                <option value="">{t("matrix.compareNone")}</option>
                {terms.filter((entry) => entry.key !== term.key).map((entry) => <option key={entry.key} value={entry.key}>{label(entry)}</option>)}
              </Select>
            </label>
            {other && <TermComparison first={label(term)} second={label(other)} rows={rows} firstKey={term.key} secondKey={other.key} />}
          </section>
        )}
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title={t("sessions.confirm.deleteTitle")}
          description={t("sessions.confirm.deleteDesc")}
          confirmLabel={t("sessions.page.deleteConfirmLabel")}
          danger
          icon={<Trash size={16} />}
          loading={busy}
          onConfirm={() => { void run(async () => { await onDeleteSession(session.id); setConfirmDelete(false); onClose(); }); }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </BaseModal>
  );
}
