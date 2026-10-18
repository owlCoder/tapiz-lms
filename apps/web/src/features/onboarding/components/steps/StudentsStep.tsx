import { useTranslation, Trans } from "react-i18next";
import { ChevronRight } from "@tapizlabs/ui";

export function StudentsStep({ subjectName, onNext }: { subjectName: string; onNext: () => void }) {
  const { t } = useTranslation("onboarding");

  const stepKeys = ["step1", "step2", "step3"] as const;

  return (
    <div className="space-y-5">
      <div className="rounded-lg">
        {stepKeys.map((key, i) => (
          <div key={key} className="flex gap-3 p-4 bg-tint-lavender rounded-lg mb-1.5">
            <div className="w-6 h-6 rounded-full bg-(--tapiz-bg-surface-muted) text-txt-2 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
              {i + 1}
            </div>
            <p className="text-sm text-txt-1 leading-relaxed">
              <Trans i18nKey={`students.${key}`} ns="onboarding" values={{ name: subjectName }} components={[<strong />]} />
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-tint-lavender border border-(--tapiz-selected-border)">
          <p className="text-xs font-semibold text-txt-1 mb-0.5">{t("students.cardRegTitle")}</p>
          <p className="text-3xs text-txt-2 font-mono">{t("students.cardRegRoute")}</p>
        </div>
        <div className="p-3 rounded-xl bg-tint-lavender border border-(--tapiz-selected-border)">
          <p className="text-xs font-semibold text-txt-1 mb-0.5">{t("students.cardEnrollTitle")}</p>
          <p className="text-3xs text-txt-2">{t("students.cardEnrollRoute")}</p>
        </div>
      </div>

      <button onClick={onNext} className="btn-primary w-full flex items-center justify-center gap-2">
        {t("students.continue")} <ChevronRight size={16} />
      </button>
    </div>
  );
}

