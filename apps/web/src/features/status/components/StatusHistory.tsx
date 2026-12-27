import { useState } from "react";
import type { TFunction } from "i18next";
import type { StatusHistoryPoint } from "../models/SystemStatus";

const SLOTS = 40;

/** Gatus-like strip: one bar for each past check, newest on the right. */
export function StatusHistory({ points, locale, t }: { points: StatusHistoryPoint[]; locale: string; t: TFunction }) {
  const [picked, setPicked] = useState<number | null>(null);
  const recent = points.slice(-SLOTS);
  const empty = SLOTS - recent.length;
  const time = (value: string) => new Date(value).toLocaleString(locale, { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
  const describe = (point: StatusHistoryPoint) => [
    time(point.checkedAt),
    t(`status.states.${point.status}`),
    point.latencyMs === undefined || point.status !== "operational" ? null : `${point.latencyMs} ms`,
  ].filter(Boolean).join(" · ");
  const known = recent.filter((point) => point.status !== "unknown");
  const failed = known.filter((point) => point.status !== "operational").length;
  const shown = picked === null ? undefined : recent[picked];

  return (
    <div className="st-history" onPointerLeave={() => setPicked(null)}>
      <p className="sr-only">{t("status.historySummary", { failed, total: known.length })}</p>
      <div className="st-bars" aria-hidden="true">
        {Array.from({ length: empty }, (_, index) => <span key={`empty-${index}`} className="st-bar" />)}
        {recent.map((point, index) => (
          <span
            key={point.checkedAt}
            className={`st-bar is-${point.status}${picked === index ? " is-picked" : ""}`}
            title={describe(point)}
            onPointerEnter={() => setPicked(index)}
            onClick={() => setPicked(index)}
          />
        ))}
      </div>
      <p className="st-history-foot" aria-hidden="true">
        {shown ? <span className="st-history-picked">{describe(shown)}</span> : (
          <>
            <span>{recent[0] ? time(recent[0].checkedAt) : ""}</span>
            <span>{recent.length > 1 ? time(recent[recent.length - 1].checkedAt) : ""}</span>
          </>
        )}
      </p>
    </div>
  );
}
