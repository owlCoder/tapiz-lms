import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, FormError, Input, SidePanel, Textarea } from "@tapizlabs/ui";
import * as Icon from "@tapizlabs/ui";
import type { MailboxSendPayload } from "@tapizlabs/sdk/mailbox";
import { useApiError } from "../../../shared/hooks/useApiError";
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
  onClose: () => void;
}

type PendingAttachment = NonNullable<MailboxSendPayload["attachments"]>[number];

function splitAddresses(value: string): string[] {
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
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

export function ComposeModal({ state, onClose }: ComposeModalProps) {
  const { t } = useTranslation("mail");
  const { resolveApiError } = useApiError();
  const { mutate: sendMail, isPending } = useSendMail();

  const [to, setTo] = useState("");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [isAttaching, setIsAttaching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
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
    setSuccess(false);
  }

  const handleFilesSelected = async (files: FileList | null) => {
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
      setAttachments((prev) => [...prev, ...next]);
    } finally {
      setIsAttaching(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  if (!state) return null;

  const handleSubmit = () => {
    setError(null);
    const toList = splitAddresses(to);
    if (toList.length === 0) { setError(t("compose.errors.toRequired")); return; }
    if (!subject.trim()) { setError(t("compose.errors.subjectRequired")); return; }
    if (!body.trim()) { setError(t("compose.errors.bodyRequired")); return; }

    sendMail(
      {
        accountId: state.accountId,
        to: toList,
        cc: cc ? splitAddresses(cc) : undefined,
        subject,
        text: body,
        inReplyTo: state.inReplyTo,
        references: state.inReplyTo ? [state.inReplyTo] : undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
      },
      {
        onSuccess: () => setSuccess(true),
        onError: (err) => setError(resolveApiError(err, t("compose.errors.sendError"))),
      },
    );
  };

  if (success) {
    return (
      <SidePanel isOpen onClose={onClose} title={t("compose.sentTitle")} icon={<Icon.Check size={18} className="text-primary-300" />}>
        <div className="flex flex-col items-center gap-4 py-8 text-center">
          <p className="text-sm text-txt-2">{t("compose.sentDescription")}</p>
          <Button type="button" icon={<Icon.Check size={14} />} onClick={onClose}>{t("compose.close")}</Button>
        </div>
      </SidePanel>
    );
  }

  return (
    <SidePanel
      isOpen
      onClose={onClose}
      title={t("compose.title")}
      icon={<Icon.Mail size={18} className="text-primary-300" />}
      closeLabel={t("compose.cancel")}
      footer={
        <div className="flex gap-2">
          <Button type="button" icon={<Icon.Send size={14} />} fullWidth loading={isPending} onClick={handleSubmit}>
            {isPending ? t("compose.sending") : t("compose.send")}
          </Button>
          <Button type="button" variant="secondary" icon={<Icon.X size={14} />} fullWidth onClick={onClose}>
            {t("compose.cancel")}
          </Button>
        </div>
      }
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
      >
        <div>
          <label className={labelCls}>{t("compose.toLabel")}</label>
          <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder={t("compose.toPlaceholder")} required />
        </div>
        <div>
          <label className={labelCls}>{t("compose.ccLabel")}</label>
          <Input value={cc} onChange={(e) => setCc(e.target.value)} placeholder={t("compose.ccPlaceholder")} />
        </div>
        <div>
          <label className={labelCls}>{t("compose.subjectLabel")}</label>
          <Input value={subject} onChange={(e) => setSubject(e.target.value)} required />
        </div>
        <div>
          <label className={labelCls}>{t("compose.bodyLabel")}</label>
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} required />
        </div>

        <div>
          <label className={labelCls}>{t("compose.attachmentsLabel")}</label>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => { void handleFilesSelected(e.target.files); }}
          />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            icon={<Icon.FileText size={14} />}
            loading={isAttaching}
            onClick={() => fileInputRef.current?.click()}
          >
            {t("compose.attachFile")}
          </Button>
          {attachments.length > 0 ? (
            <ul className="mt-2 flex flex-col gap-1">
              {attachments.map((attachment, index) => (
                <li key={`${attachment.filename}-${index}`} className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-ink-300/70 px-3 py-2 text-sm">
                  <span className="truncate text-txt-2">{attachment.filename}</span>
                  <button
                    type="button"
                    aria-label={t("compose.removeAttachment")}
                    className="shrink-0 text-txt-4 transition-colors hover:text-warn"
                    onClick={() => removeAttachment(index)}
                  >
                    <Icon.X size={14} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <FormError message={error} />
      </form>
    </SidePanel>
  );
}
