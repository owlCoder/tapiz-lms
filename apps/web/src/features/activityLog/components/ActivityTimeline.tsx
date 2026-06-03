import type { ActivityLogDto } from "../services/activityLogService";

interface ActivityTimelineProps {
  items: ActivityLogDto[];
  loading?: boolean;
}

const entityLabel: Record<string, string> = {
  post:        "Objava",
  material:    "Materijal",
  quiz:        "Kviz",
  form:        "Forma",
  session:     "Seansa",
  scoresheet:  "Tablica",
  practical:   "Aktivnost",
};

const actionLabel: Record<string, string> = {
  created:     "kreirana",
  updated:     "izmenjena",
  deleted:     "obrisana",
  published:   "objavljena",
  unpublished: "povučena",
  locked:      "zaključana",
  graded:      "ocenjena",
  submitted:   "predata",
};

const entityColor: Record<string, string> = {
  post:       "#3b82f6",
  material:   "#8b5cf6",
  quiz:       "#f59e0b",
  form:       "#22c55e",
  session:    "#06b6d4",
  scoresheet: "#ec4899",
  practical:  "#f97316",
};

export function ActivityTimeline({ items, loading }: ActivityTimelineProps) {
  if (loading) {
    return <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>Učitavanje...</div>;
  }
  if (!items.length) {
    return <div className="text-sm" style={{ color: "var(--color-txt-3)" }}>Nema aktivnosti</div>;
  }

  const grouped = new Map<string, ActivityLogDto[]>();
  for (const item of items) {
    const day = new Date(item.createdAt).toLocaleDateString("sr", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    const list = grouped.get(day) ?? [];
    list.push(item);
    grouped.set(day, list);
  }

  return (
    <div className="space-y-4">
      {Array.from(grouped.entries()).map(([day, dayItems]) => (
        <div key={day}>
          <div className="mb-2 text-xs font-medium" style={{ color: "var(--color-txt-3)" }}>
            {day}
          </div>
          <div className="space-y-1">
            {dayItems.map((item) => (
              <ActivityItem key={item.id} item={item} />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function ActivityItem({ item }: { item: ActivityLogDto }) {
  const color = entityColor[item.entity] ?? "#6b7280";
  const time  = new Date(item.createdAt).toLocaleTimeString("sr", {
    hour:   "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="flex items-start gap-3 py-1.5">
      <div
        className="mt-1.5 h-2 w-2 flex-shrink-0 rounded-full"
        style={{ background: color }}
      />
      <div className="min-w-0 flex-1 text-sm" style={{ color: "var(--color-txt-1)" }}>
        <span className="font-medium">{entityLabel[item.entity] ?? item.entity}</span>
        {item.entityTitle ? ` „${item.entityTitle}"` : ""}{" "}
        <span style={{ color: "var(--color-txt-3)" }}>{actionLabel[item.action] ?? item.action}</span>
      </div>
      <span className="flex-shrink-0 text-xs" style={{ color: "var(--color-txt-3)" }}>
        {time}
      </span>
    </div>
  );
}
