import { useTranslation } from "react-i18next";
import { Book, Users, Calendar, QrCode, ChevronRight } from "../../../../shared/components/icons";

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
      <div className="rounded-xl bg-primary-50 border border-primary-100 p-5">
        <p className="text-sm text-primary-800 leading-relaxed">{t("welcome.description")}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {features.map(({ icon: Icon, label, desc }) => (
          <div key={label} className="p-3 rounded-xl bg-gray-50 border border-gray-100">
            <div className="flex items-center gap-2 mb-1">
              <Icon size={14} className="text-primary-600 shrink-0" />
              <p className="text-xs font-semibold text-gray-800">{label}</p>
            </div>
            <p className="text-[10px] text-gray-500 leading-snug">{desc}</p>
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
