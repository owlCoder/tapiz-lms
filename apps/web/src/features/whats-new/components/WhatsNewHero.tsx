import { useTranslation } from "react-i18next";
import { WeekStrip } from "../../../shared/components/ui/WeekStrip";
import { formatChangelogDate } from "../../../pages/public/changelog/utils";

/** The lime band of the release: its version, date and headline. */
export function WhatsNewHero({ version, date }: { version: string; date: string }) {
  const { t, i18n } = useTranslation("misc");

  return (
    <div className="whatsnew-hero">
      <p>
        <strong>v{version}</strong>
        <time dateTime={date}>{formatChangelogDate(date, i18n.language)}</time>
      </p>
      <h4>{t("misc:whatsNew.headline")}</h4>
      <WeekStrip current={15} />
    </div>
  );
}
