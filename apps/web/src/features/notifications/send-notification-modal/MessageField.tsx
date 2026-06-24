import { useNamespace } from "../../../i18n/useNamespace";

interface MessageFieldProps {
  message: string;
  onChange: (value: string) => void;
}

export function MessageField({ message, onChange }: MessageFieldProps) {
  const { t } = useNamespace("notifications");
  const isOverLimit = message.length > 500;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-[var(--color-txt-4)]">
        {t("modal.messageLabel")}
      </p>
      <textarea
        rows={4}
        value={message}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full resize-none border px-3 py-2.5 text-sm text-[var(--color-txt-1)] outline-none transition-colors duration-150 ${
          isOverLimit
            ? "border-[var(--color-warn)] bg-[var(--color-ink-300)]"
            : "border-[var(--color-border-hi)] bg-[var(--color-ink-300)] focus:border-[var(--color-primary-300)]"
        }`}
        placeholder={t("modal.messagePlaceholder")}
      />
      <p className={`text-right text-[10px] ${isOverLimit ? "text-[var(--color-warn)]" : "text-[var(--color-txt-4)]"}`}>
        {t("modal.charCount", { count: message.length })}
      </p>
    </div>
  );
}

