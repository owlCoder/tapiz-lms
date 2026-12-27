import { BaseModal, Button, Check, InfoBanner, UserPlus, X } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface ImportStudentsConfirmPanelProps {
  isOpen: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ImportStudentsConfirmPanel({ isOpen, onConfirm, onClose }: ImportStudentsConfirmPanelProps) {
  const { t } = useNamespace("scoresheet");

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={t("importStudentsPanel.title")}
      icon={<UserPlus size={18} />}
      footer={(
        <>
          <Button variant="secondary" icon={<X size={15} />} onClick={onClose}>{t("importStudentsPanel.cancel")}</Button>
          <Button icon={<Check size={15} />} onClick={onConfirm}>{t("importStudentsPanel.confirm")}</Button>
        </>
      )}
    >
      <div className="space-y-3 text-left">
        <p className="text-sm text-txt-2">{t("importStudentsPanel.intro")}</p>
        <ul className="space-y-2">
          {(["bulletAdd", "bulletUpdate", "bulletKeep"] as const).map((key) => (
            <li key={key} className="flex items-start gap-2.5 text-sm text-txt-2">
              <Check size={15} className="mt-0.5 shrink-0 text-good" />
              {t(`importStudentsPanel.${key}`)}
            </li>
          ))}
        </ul>
        <InfoBanner text={t("importStudentsPanel.note")} />
      </div>
    </BaseModal>
  );
}
