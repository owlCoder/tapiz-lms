import { BaseModal, FormError, QrCode, RefreshCw } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useMyQrCode } from "./useMyQrCode";

interface MyCodeDialogProps {
  name: string;
  onClose: () => void;
}

/** The student's own code, as large as the screen allows, for staff to scan. */
export function MyCodeDialog({ name, onClose }: MyCodeDialogProps) {
  const { t } = useNamespace("misc");
  const { image, secondsLeft, isError } = useMyQrCode();

  return (
    <BaseModal isOpen onClose={onClose} title={t("myQr.page.title")} icon={<QrCode size={20} />} xShown closeLabel={t("scan.page.closeCode")}>
      <div className="flex flex-col items-center gap-3 text-center">
        {isError ? <FormError message={t("myQr.page.loadError")} /> : (
          // Black on white in every theme, so that any camera can read it.
          <div className="aspect-square w-full max-w-80 rounded-2xl border border-(--tapiz-card-border) bg-white p-3">
            {image && <img src={image} alt={t("myQr.page.title")} className="size-full" />}
          </div>
        )}
        <p className="text-lg font-bold text-txt-1">{name}</p>
        <p className="inline-flex items-center gap-2 text-sm text-txt-3">
          <RefreshCw size={14} aria-hidden className={secondsLeft === 0 ? "animate-spin" : undefined} />
          {secondsLeft !== null && secondsLeft > 0 ? t("myQr.page.refreshesIn", { seconds: secondsLeft }) : t("myQr.page.refreshing")}
        </p>
        <p className="text-sm text-txt-2">{t("myQr.page.hint")}</p>
      </div>
    </BaseModal>
  );
}
