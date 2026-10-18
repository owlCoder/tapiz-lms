import { useTranslation } from "react-i18next";
import { Book, Users, Calendar, QrCode, ChevronRight } from "@tapizlabs/ui";

export function WelcomeStep({ onNext }: { onNext: () => void }) {
  const { t } = useTranslation("onboarding");

  const features = [
    { icon: Book, label: t("welcome.features.subjects"), desc: t("welcome.features.subjectsDesc") },
    { icon: Users, label: t("welcome.features.students"), desc: t("welcome.features.studentsDesc") },
    { icon: Calendar, label: t("welcome.features.sessions"), desc: t("welcome.features.sessionsDesc") },
    { icon: QrCode, label: t("welcome.features.qr"), desc: t("welcome.features.qrDesc") },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-tint-lavender border border-(--tapiz-selected-border) p-5">
        <p className="text-sm text-txt-2 leading-relaxed">{t("welcome.description")}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {features.map(({ icon: Icon, label, desc }) => (
          <div key={label} className="p-3 rounded-xl bg-ink-200 border border-border">
            <div className="flex items-center gap-2 mb-1">
              <Icon size={14} className="text-primary-300 shrink-0" />
              <p className="text-xs font-semibold text-txt-1">{label}</p>
            </div>
            <p className="text-3xs text-txt-2 leading-snug">{desc}</p>
          </div>
        ))}
      </div>

      <button
        onClick={onNext}
        className="btn-primary w-full flex items-center justify-center gap-2"
      >
        {t("welcome.start")} <ChevronRight size={16} />
      </button>
    </div>
  );
}

