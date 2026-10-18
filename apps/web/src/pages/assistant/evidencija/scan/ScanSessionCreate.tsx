import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, FormError, Input, Plus, Select } from "@tapizlabs/ui";
import { sessionService } from "@tapizlabs/sdk/attendance";
import { SESSION_TYPES, type Session } from "../../../../shared/models/Session";
import { useApiError } from "../../../../shared/hooks/useApiError";

interface Props { subjectId: number; sessions: Session[]; onBeforeCreate: () => void; onCreated: (subjectId: number, sessionId: number) => Promise<void> }

export function ScanSessionCreate({ subjectId, sessions, onBeforeCreate, onCreated }: Props) {
  const { t } = useTranslation("attendance");
  const { resolveApiError } = useApiError();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(SESSION_TYPES[0]);
  const [number, setNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const suggested = Math.max(0, ...sessions.filter(s => s.sessionType === type).map(s => s.sessionNumber)) + 1;
  const value = number;
  return <div className="relative mt-4 space-y-3">
    <Button variant="secondary" icon={<Plus size={15} />} onClick={() => { onBeforeCreate(); if (!open) setNumber(String(suggested)); setOpen(!open); }} disabled={busy}>
      {t("scanStudents.page.createSession")}
    </Button>
    {open && <form className="grid items-end gap-3 sm:grid-cols-3" onSubmit={event => {
      event.preventDefault();
      const num = Number(value);
      if (busy || !Number.isSafeInteger(num) || num < 1) return;
      onBeforeCreate(); setBusy(true); setError(null);
      void sessionService.generate(subjectId, num, type).then(async response => {
        await onCreated(subjectId, response.data.sessionId); setOpen(false); setNumber("");
      }).catch((e: unknown) => setError(resolveApiError(e, t("qr.page.errGenerate")))).finally(() => setBusy(false));
    }}>
      <label className="space-y-1.5"><span className="text-xs font-semibold text-txt-2">{t("qr.page.typeLabel")}</span>
        <Select value={type} disabled={busy} onChange={e => { setType(e.target.value as typeof type); setNumber(String(Math.max(0, ...sessions.filter(s => s.sessionType === e.target.value).map(s => s.sessionNumber)) + 1)); }}>
          {SESSION_TYPES.map(item => <option key={item} value={item}>{t(`sessionTypes.${item}`)}</option>)}
        </Select>
      </label>
      <label className="space-y-1.5"><span className="text-xs font-semibold text-txt-2">{t("qr.page.numberLabel")}</span>
        <Input type="number" min={1} step={1} required value={value} disabled={busy} onChange={e => setNumber(e.target.value)} />
      </label>
      <Button type="submit" icon={<Plus size={15} />} disabled={busy} loading={busy}>{t("scanStudents.page.createAndSelect")}</Button>
    </form>}
    <FormError message={error} />
  </div>;
}
