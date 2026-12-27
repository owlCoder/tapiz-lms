import { useTranslation } from "react-i18next";

export function WhatsNewDots({ current, total, onGo }: { current: number; total: number; onGo: (index: number) => void }) {
  const { t } = useTranslation("misc");
  return (
    <div className="whatsnew-dots">
      {Array.from({ length: total }, (_, index) => (
        <button
          key={index}
          type="button"
          aria-label={t("misc:whatsNew.goTo", { number: index + 1 })}
          aria-current={index === current ? "step" : undefined}
          onClick={() => onGo(index)}
        />
      ))}
      <span>{t("misc:whatsNew.progress", { current: current + 1, total })}</span>
    </div>
  );
}
