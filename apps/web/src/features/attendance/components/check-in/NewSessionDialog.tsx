import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, FormError, Input, Plus, QrCode, Select, X, BaseModal } from "@tapizlabs/ui";
import { sessionService } from "@tapizlabs/sdk/attendance";
import { SESSION_TYPES, type Session, type SessionType } from "../../../../shared/models/Session";
import { useApiError } from "../../../../shared/hooks/useApiError";

interface Props {
  subjectId: number;
  sessions: Session[];
  onClose: () => void;
  onCreated: (subjectId: number, sessionId: number) => Promise<void> | void;
}

const nextNumber = (sessions: Session[], type: SessionType) =>
  Math.max(0, ...sessions.filter((session) => session.sessionType === type).map((session) => session.sessionNumber)) + 1;

/** A new session with its code; the number follows the last one of the same type. */
export function NewSessionDialog({ subjectId, sessions, onClose, onCreated }: Props) {
  const { t } = useTranslation("attendance");
  const { resolveApiError } = useApiError();
  const [type, setType] = useState<SessionType>(SESSION_TYPES[0]);
  const [number, setNumber] = useState(() => String(nextNumber(sessions, SESSION_TYPES[0])));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const create = () => {
    const value = Number(number);
    if (busy || !Number.isSafeInteger(value) || value < 1) { setError(t("qr.page.errInvalidNumber")); return; }
    setBusy(true);
    setError(null);
    void sessionService.generate(subjectId, value, type)
      .then((response) => onCreated(subjectId, response.data.sessionId))
      .catch((e: unknown) => setError(resolveApiError(e, t("qr.page.errGenerate"))))
      .finally(() => setBusy(false));
  };

  return (
    <BaseModal
      isOpen
      onClose={() => { if (!busy) onClose(); }}
      title={t("qr.page.newQR")}
      icon={<QrCode size={18} />}
      footer={<>
        <Button variant="secondary" icon={<X size={14} />} onClick={onClose} disabled={busy}>{t("checkIn.cancel")}</Button>
        <Button variant="primary" icon={<Plus size={15} />} onClick={create} loading={busy}>{t("qr.page.createBtn")}</Button>
      </>}
    >
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); create(); }}>
        <label className="block"><span className="label">{t("qr.page.typeLabel")}</span>
          <Select value={type} disabled={busy} onChange={(event) => { const next = event.target.value as SessionType; setType(next); setNumber(String(nextNumber(sessions, next))); }}>
            {SESSION_TYPES.map((item) => <option key={item} value={item}>{t(`sessionTypes.${item}`, { defaultValue: item })}</option>)}
          </Select>
        </label>
        <label className="block"><span className="label">{t("qr.page.numberLabel")}</span>
          <Input type="number" min={1} step={1} inputMode="numeric" value={number} disabled={busy} onChange={(event) => setNumber(event.target.value)} />
        </label>
        <button type="submit" hidden />
        <FormError message={error} />
      </form>
    </BaseModal>
  );
}
