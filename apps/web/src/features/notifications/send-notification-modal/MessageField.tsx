import { Textarea } from "@stative/ui";
import { useNamespace } from "../../../i18n/useNamespace";

interface MessageFieldProps {
  message: string;
  onChange: (value: string) => void;
}

export function MessageField({ message, onChange }: MessageFieldProps) {
  const { t } = useNamespace("notifications");
  const isOverLimit = message.length > 500;

  return (
    <label className="block text-xs font-semibold text-txt-2">
      {t("modal.messageLabel")}
      <Textarea
        rows={8}
        value={message}
        invalid={isOverLimit}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full resize-none text-sm font-normal"
        placeholder={t("modal.messagePlaceholder")}
      />
      <span className={`mt-1 block text-right text-2xs font-normal tabular-nums ${isOverLimit ? "text-warn" : "text-txt-4"}`}>
        {t("modal.charCount", { count: message.length })}
      </span>
    </label>
  );
}
