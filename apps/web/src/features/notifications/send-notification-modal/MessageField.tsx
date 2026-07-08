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
      <p className="text-[11px] font-semibold uppercase tracking-widest text-txt-4">
        {t("modal.messageLabel")}
      </p>
      <textarea
        rows={4}
        value={message}
        onChange={(event) => onChange(event.target.value)}
        className={`w-full resize-none border px-3 py-2.5 text-sm text-txt-1 outline-none transition-colors duration-150 ${
          isOverLimit
            ? "border-warn bg-ink-300"
            : "border-border-hi bg-ink-300 focus:border-primary-300"
        }`}
        placeholder={t("modal.messagePlaceholder")}
      />
      <p className={`text-right text-[10px] ${isOverLimit ? "text-warn" : "text-txt-4"}`}>
        {t("modal.charCount", { count: message.length })}
      </p>
    </div>
  );
}

