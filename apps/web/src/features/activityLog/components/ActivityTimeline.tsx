import { useTranslation } from "react-i18next";
import { EmptyState, History } from "@tapizlabs/ui";
import type { ActivityLogDto } from "@tapizlabs/sdk/activity-log";
import { ActivityTimelineSkeleton } from "./ActivityTimelineSkeleton";

interface ActivityTimelineProps {
  items: ActivityLogDto[];
  loading?: boolean;
}

// Entity categories, drawn from the theme's categorical hues (never the status colors).
const entityColor: Record<string, string> = {
  post:       "var(--color-primary-300)",
  material:   "var(--color-cat-violet)",
  quiz:       "var(--color-signal-400)",
  form:       "var(--color-txt-1)",
  session:    "var(--color-primary-500)",
  scoresheet: "var(--color-txt-3)",
  practical:  "var(--color-signal-300)",
};

const localeByLanguage: Record<string, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-US",
  fr: "fr-FR",
  hu: "hu-HU",
};

export function ActivityTimeline({ items, loading }: ActivityTimelineProps) {
  const { t, i18n } = useTranslation("dashboard");

  if (loading) {
    return <ActivityTimelineSkeleton />;
  }
  if (!items.length) {
    return <EmptyState size="compact" surface={false} icon={<History size={20} />} title={t("activity.empty")} description={t("activity.emptyHint")} />;
  }

  const locale = localeByLanguage[i18n.language] ?? i18n.language;
  const grouped = new Map<string, ActivityLogDto[]>();
  for (const item of items) {
    const day = new Date(item.createdAt).toLocaleDateString(locale, {
      weekday: "long",
      month:   "short",
      day:     "numeric",
    });
    const list = grouped.get(day) ?? [];
    list.push(item);
    grouped.set(day, list);
  }

  return (
    <div className="space-y-4">
      {Array.from(grouped.entries()).map(([day, dayItems]) => (
        <div key={day}>
          <div className="mb-2 text-xs font-medium text-txt-3">{day}</div>
          <div className="space-y-1">
            {dayItems.map((item) => (
              <ActivityItem key={item.id} item={item} locale={locale} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ActivityItem({ item, locale }: { item: ActivityLogDto; locale: string }) {
  const { t } = useTranslation("dashboard");
  const color = entityColor[item.entity] ?? "var(--color-txt-4)";
  const time  = new Date(item.createdAt).toLocaleTimeString(locale, {
    hour:   "2-digit",
    minute: "2-digit",
  });
  const entity = t(`activity.entities.${item.entity}`, { defaultValue: item.entity });
  const action = t(`activity.actions.${item.action}`, { defaultValue: item.action });

  return (
    <div className="flex items-start gap-3 py-1.5">
      <div
        className="mt-1.5 h-2 w-2 shrink-0"
        style={{ background: color, borderRadius: "50%" }}
      />
      <div className="min-w-0 flex-1 text-sm text-txt-1">
        <span className="font-medium">{entity}</span>
        {item.entityTitle ? ` „${item.entityTitle}"` : ""}{" "}
        <span className="text-txt-3">{action}</span>
      </div>
      <span className="shrink-0 text-xs text-txt-3">{time}</span>
    </div>
  );
}
