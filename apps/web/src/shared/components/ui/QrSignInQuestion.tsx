import { Button, Check, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";

/**
 * Asked before a QR code signs another device in. The code alone proves nothing: whoever made it
 * receives the session, so a link or a picture sent by somebody else must never be enough.
 */
export function QrSignInQuestion({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const { t } = useNamespace("auth");
  return (
    <div className="flex w-full flex-col items-center gap-4 text-center">
      <div>
        <p className="text-lg font-bold text-txt-1">{t("login.qr.askTitle")}</p>
        <p className="mt-2 text-sm text-txt-2">{t("login.qr.askBody")}</p>
      </div>
      <div className="flex w-full flex-col gap-2">
        <Button variant="secondary" fullWidth size="lg" icon={<X size={16} />} onClick={onCancel}>{t("login.qr.askCancel")}</Button>
        <Button variant="primary" fullWidth size="lg" icon={<Check size={16} />} onClick={onConfirm}>{t("login.qr.askConfirm")}</Button>
      </div>
    </div>
  );
}
