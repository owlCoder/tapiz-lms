import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, FileText, FormError, Input, Mail, Send, Textarea, X } from "@tapizlabs/ui";
import type { MailboxSendPayload } from "@tapizlabs/sdk/mailbox";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useToast } from "../../../shared/hooks/useToast";
import { useSendMail } from "../hooks/useMailbox";

const labelCls = "mb-1.5 block text-xs font-semibold text-txt-3";

export interface ComposeState {
  accountId: number;
  to?: string;
  subject?: string;
  inReplyTo?: string;
  body?: string;
}

interface ComposeModalProps {
  state: ComposeState | null;
  /** The address the message is sent from. */
  from?: string;
  onClose: () => void;
}

type PendingAttachment = NonNullable<MailboxSendPayload["attachments"]>[number];

function splitAddresses(value: string): string[] {
  return value.split(",").map((address) => address.trim()).filter(Boolean);
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export function ComposeModal({ state, from, onClose }: ComposeModalProps) {
  const { t } = useTranslation("mail");
  const { resolveApiError } = useApiError();
  const { showToast } = useToast();
  const { mutate: sendMail, isPending } = useSendMail();

  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [isAttaching, setIsAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [prevState, setPrevState] = useState<ComposeState | null>(null);
  if (state !== prevState) {
    setPrevState(state);
    setTo(state?.to ?? "");
    setCc("");
    setSubject(state?.subject ?? "");
    setBody(state?.body ?? "");
    setAttachments([]);
    setError(null);
  }

  if (!state) return null;

  const addFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsAttaching(true);
    try {
      const next = await Promise.all(
        Array.from(files).map(async (file) => ({
          filename: file.name,
          contentType: file.type || "application/octet-stream",
          contentBase64: await readFileAsBase64(file),
        })),
      );
      setAttachments((previous) => [...previous, ...next]);
    } finally {
      setIsAttaching(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const send = () => {
    setError(null);
    const recipients = splitAddresses(to);
    if (recipients.length === 0) { setError(t("compose.errors.toRequired")); return; }
    if (!subject.trim()) { setError(t("compose.errors.subjectRequired")); return; }
    if (!body.trim()) { setError(t("compose.errors.bodyRequired")); return; }

    sendMail(
      {
        accountId: state.accountId,
        to: recipients,
        cc: cc ? splitAddresses(cc) : undefined,
        subject,
        text: body,
        inReplyTo: state.inReplyTo,
        references: state.inReplyTo ? [state.inReplyTo] : undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
      },
      {
        onSuccess: () => {
          showToast(t("compose.sentDescription"), true);
          onClose();
        },
        onError: (err) => setError(resolveApiError(err, t("compose.errors.sendError"))),
      },
    );
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      // A stray press beside the dialog must not throw away a written message.
      closeOnBackdrop={false}
      size="lg"
      title={t("compose.title")}
      subtitle={from}
      icon={<Mail size={20} />}
      footer={
        <>
          <Button type="button" variant="secondary" icon={<X size={14} />} onClick={onClose}>{t("compose.cancel")}</Button>
          <Button type="button" icon={<Send size={14} />} loading={isPending} onClick={send}>{isPending ? t("compose.sending") : t("compose.send")}</Button>
        </>
      }
    >
      <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); send(); }}>
        <label>
          <span className={labelCls}>{t("compose.toLabel")}</span>
          <Input value={to} onChange={(event) => setTo(event.target.value)} placeholder={t("compose.toPlaceholder")} inputMode="email" required />
        </label>
        <label>
          <span className={labelCls}>{t("compose.ccLabel")}</span>
          <Input value={cc} onChange={(event) => setCc(event.target.value)} placeholder={t("compose.ccPlaceholder")} inputMode="email" />
        </label>
        <label>
          <span className={labelCls}>{t("compose.subjectLabel")}</span>
          <Input value={subject} onChange={(event) => setSubject(event.target.value)} required />
        </label>
        <label>
          <span className={labelCls}>{t("compose.bodyLabel")}</span>
          <Textarea value={body} onChange={(event) => setBody(event.target.value)} rows={8} required />
        </label>

        <div>
          <input ref={fileInputRef} type="file" multiple className="hidden" onChange={(event) => void addFiles(event.target.files)} />
          <Button type="button" size="sm" variant="secondary" icon={<FileText size={14} />} loading={isAttaching} onClick={() => fileInputRef.current?.click()}>
            {t("compose.attachFile")}
          </Button>
          {attachments.length > 0 && (
            <ul className="mt-2 overflow-hidden rounded-(--tapiz-radius-card) border border-(--tapiz-card-border)">
              {attachments.map((attachment, index) => (
                <li key={`${attachment.filename}-${index}`} className="flex items-center gap-2 border-t border-(--tapiz-card-border) py-1 pl-3 pr-1 text-sm first:border-t-0">
                  <span className="min-w-0 flex-1 truncate text-txt-1">{attachment.filename}</span>
                  <Button type="button" size="sm" variant="ghost" icon={<X size={14} />} onClick={() => setAttachments((previous) => previous.filter((_, position) => position !== index))}>
                    {t("compose.removeAttachment")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <FormError message={error} />
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}
