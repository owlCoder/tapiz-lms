import { useTranslation } from "react-i18next";
import { ActivityMenu, BaseModal, Book, Button, Clipboard, Layers, Users, X } from "@tapizlabs/ui";

interface Props { open: boolean; onClose: () => void; }

export function AdminGuide({ open, onClose }: Props) {
  const { t } = useTranslation("onboarding");
  if (!open) return null;

  const SECTIONS = [
    { icon: <Layers size={16} />, key: "universities" },
    { icon: <Book size={16} />, key: "faculties" },
    { icon: <Users size={16} />, key: "assistants" },
    { icon: <ActivityMenu size={16} />, key: "students" },
    { icon: <Clipboard size={16} />, key: "managers" },
  ];

  return (
    <BaseModal
      isOpen={open}
      onClose={onClose}
      title={t("adminGuide.title")}
      subtitle={t("adminGuide.badge")}
      icon={<Layers size={20} />}
      size="lg"
      xShown
    >
      <div className="space-y-4">
        <p className="rounded-xl border border-border/55 bg-ink-300/35 px-4 py-3 text-xs-plus leading-relaxed text-txt-2">
          {t("adminGuide.intro")}
        </p>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {SECTIONS.map(({ icon, key }) => (
            <div key={key} className="flex gap-3 rounded-xl border border-border/55 bg-ink-300/25 p-3.5 transition-colors hover:border-border-hi/75 hover:bg-ink-300/40">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-300/18 bg-primary-300/8 text-primary-300">{icon}</div>
              <div className="min-w-0">
                <div className="font-display text-sm font-semibold text-txt-1">{t(`adminGuide.sections.${key}.title`)}</div>
                <div className="mt-1 text-xs leading-relaxed text-txt-3">{t(`adminGuide.sections.${key}.desc`)}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-warn/20 bg-warn/7 p-3.5">
          <div className="text-xs font-semibold text-warn">{t("adminGuide.note")}</div>
          <p className="mt-1 text-xs leading-relaxed text-txt-3">{t("adminGuide.noteText")}</p>
        </div>

        <div className="flex justify-end border-t border-border/55 pt-4">
          <Button icon={<X size={14} />} variant="primary" size="sm" onClick={onClose}>{t("adminGuide.close")}</Button>
        </div>
      </div>
    </BaseModal>
  );
}
