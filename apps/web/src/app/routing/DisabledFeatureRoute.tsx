import { useTranslation } from "react-i18next";
import { CalendarMonth } from "@tapizlabs/ui";
import { FeatureUnavailablePage } from "../../shared/components/ui/FeatureUnavailablePage";

/**
 * Timetable is still visible throughout the product but is switched off while it
 * is being reworked. Its nav entries are rendered non-navigable, so these routes
 * are only reachable by typing the URL; they render an explanation rather than a
 * feature that does not behave correctly yet.
 *
 * To re-enable: drop these two routes back to `<MyTimetablePage />` /
 * `<FMTimetablePage />` in `AppRoutes.tsx` and remove `disabled: true` from the
 * two timetable entries in `config/navConfig.ts`.
 */
export function TimetableUnavailablePage() {
  const { t } = useTranslation("timetable");
  return <FeatureUnavailablePage title={t("page.title")} icon={<CalendarMonth size={24} />} />;
}

export function MyTimetableUnavailablePage() {
  const { t } = useTranslation("timetable");
  return <FeatureUnavailablePage title={t("myTimetable.title")} icon={<CalendarMonth size={24} />} />;
}
