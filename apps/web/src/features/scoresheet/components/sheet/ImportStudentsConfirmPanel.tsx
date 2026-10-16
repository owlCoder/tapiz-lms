import { SidePanel, Button, Check, X, UserPlus, InfoBanner } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface ImportStudentsConfirmPanelProps {
  isOpen: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ImportStudentsConfirmPanel({ isOpen, onConfirm, onClose }: ImportStudentsConfirmPanelProps) {
  const { t } = useNamespace("scoresheet");

  return (
    <SidePanel
      isOpen={isOpen}
      onClose={onClose}
      title={t("importStudentsPanel.title")}
      subtitle={t("importStudentsPanel.subtitle")}
      icon={<UserPlus size={18} className="text-txt-3" />}
      footer={
        <div className="flex gap-2">
          <Button variant="primary" icon={<Check size={14} />} onClick={onConfirm} className="flex-1">
            {t("importStudentsPanel.confirm")}
          </Button>
          <Button variant="secondary" icon={<X size={14} />} onClick={onClose} className="flex-1">
            {t("importStudentsPanel.cancel")}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm leading-relaxed text-txt-2">{t("importStudentsPanel.intro")}</p>
        <ul className="space-y-2.5">
          {(["bulletAdd", "bulletUpdate", "bulletKeep"] as const).map((key) => (
            <li key={key} className="flex items-start gap-2.5 rounded-lg border border-border bg-ink-200 p-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-(--tapiz-bg-surface-muted) text-txt-2">
                <Check size={11} />
              </span>
              <span className="text-sm leading-relaxed text-txt-2">{t(`importStudentsPanel.${key}`)}</span>
            </li>
          ))}
        </ul>
        <InfoBanner text={t("importStudentsPanel.note")} />
      </div>
    </SidePanel>
  );
}
