import { Bell, X } from "../../../shared/components/icons";
import { Button } from "../../../shared/components/ui/forms/Button";
import { useNamespace } from "../../../i18n/useNamespace";

interface SendNotificationFooterProps {
  sent: number | null;
  canSend: boolean;
  sendPending: boolean;
  onClose: () => void;
  onSend: () => void;
}

export function SendNotificationFooter({
  sent,
  canSend,
  sendPending,
  onClose,
  onSend,
}: SendNotificationFooterProps) {
  const { t } = useNamespace("notifications");

  return (
    <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--color-border)] px-6 py-4">
      {sent !== null ? (
        <Button variant="secondary" size="sm" icon={<X size={13} />} onClick={onClose}>
          {t("modal.close")}
        </Button>
      ) : (
        <>
          <Button variant="ghost" size="sm" icon={<X size={13} />} onClick={onClose} disabled={sendPending}>
            {t("modal.cancel")}
          </Button>
          <Button size="sm" icon={<Bell size={13} />} disabled={!canSend} loading={sendPending} onClick={onSend}>
            {t("modal.send")}
          </Button>
        </>
      )}
    </div>
  );
}

