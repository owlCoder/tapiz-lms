import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { env } from "../../../../lib/env";
import styles from "./UptimeGraph.module.css";

interface UptimeDay {
  date: string;
  uptimePercentage: number | null;
  avgResponseMs: number | null;
}

interface UptimeService {
  name: string;
  days: UptimeDay[];
  currentStatus?: string;
}

const DAYS = 30;

function barColor(pct: number | null): string {
  if (pct === null) return "var(--color-ink-400)";
  if (pct >= 99) return "#1D9E75";
  if (pct >= 90) return "#BA7517";
  return "#D4537E";
}

function avgUptime(days: UptimeDay[]): number | null {
  const valid = days.filter(d => d.uptimePercentage !== null);
  if (!valid.length) return null;
  return valid.reduce((s, d) => s + d.uptimePercentage!, 0) / valid.length;
}

function UptimeBar({ day, index, total }: { day: UptimeDay; index: number; total: number }) {
  const [show, setShow] = useState(false);
  const daysAgo = total - 1 - index;

  return (
    <div
      className={styles.bar}
      style={{ background: barColor(day.uptimePercentage) }}
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {show && (
        <div className={styles.tooltip}>
          <div className={styles.tooltipDate}>{day.date}</div>
          <div className={styles.tooltipPct}>
            {day.uptimePercentage !== null ? `${day.uptimePercentage.toFixed(2)}%` : "—"}
            {day.avgResponseMs !== null && ` · ${day.avgResponseMs}ms`}
          </div>
          {daysAgo > 0 && (
            <div className={styles.tooltipPct}>{daysAgo}d ago</div>
          )}
        </div>
      )}
    </div>
  );
}

function ServiceUptimeRow({ svc, daysLabel }: { svc: UptimeService; daysLabel: string }) {
  const { t } = useTranslation("misc");
  const avg = avgUptime(svc.days);
  const color = barColor(avg);

  const statusKey = svc.currentStatus === "outage" ? "down"
    : svc.currentStatus === "degraded" ? "degraded"
    : "operational";
  const statusLabel = t(`status.serviceStatus.${statusKey}`);

  return (
    <div className={styles.serviceRow}>
      <div className={styles.header}>
        <span className={styles.name}>{svc.name}</span>
        <div className={styles.headerRight}>
          {avg !== null && (
            <span className={styles.uptimePct}>{avg.toFixed(2)}%</span>
          )}
          <span className={styles.statusLabel} style={{ color }}>
            {statusLabel}
          </span>
        </div>
      </div>
      <div className={styles.barsWrapper}>
        <div className={styles.bars}>
          {svc.days.map((d, i) => (
            <UptimeBar key={d.date} day={d} index={i} total={svc.days.length} />
          ))}
        </div>
        <div className={styles.labels}>
          <span>{daysLabel}</span>
          <span>{t("status.uptimeToday")}</span>
        </div>
      </div>
    </div>
  );
}

function padDays(days: UptimeDay[], count: number): UptimeDay[] {
  const today = new Date();
  const byDate = new Map(days.map(d => [d.date, d]));
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (count - 1 - i));
    const iso = d.toISOString().slice(0, 10);
    return byDate.get(iso) ?? { date: iso, uptimePercentage: null, avgResponseMs: null };
  });
}

export function UptimeGraph() {
  const { t } = useTranslation("misc");
  const [services, setServices] = useState<UptimeService[] | null>(null);

  useEffect(() => {
    fetch(`${env.VITE_API_URL}/status/uptime?days=${DAYS}`)
      .then(r => r.ok ? r.json() as Promise<{ services: UptimeService[] }> : Promise.reject())
      .then(d => setServices(d.services.map(svc => ({ ...svc, days: padDays(svc.days, DAYS) }))))
      .catch(() => setServices([]));
  }, []);

  if (services === null) return (
    <div className={styles.container} style={{ border: "1px solid var(--color-border)" }}>
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className={styles.serviceRow} style={{ borderBottom: i < 3 ? "1px solid var(--color-border)" : "none" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
            <div className="animate-pulse" style={{ height: 10, width: 120, background: "var(--color-ink-400)", borderRadius: 2 }} />
            <div className="animate-pulse" style={{ height: 10, width: 60, background: "var(--color-ink-400)", borderRadius: 2 }} />
          </div>
          <div className="animate-pulse" style={{ height: 32, background: "var(--color-ink-400)", borderRadius: 1 }} />
        </div>
      ))}
    </div>
  );

  if (services.length === 0) return (
    <div style={{ fontSize: "0.8125rem", color: "var(--color-txt-4)", padding: "0.5rem 0" }}>
      {t("status.uptimeNoData")}
    </div>
  );

  const daysLabel = t("status.uptimeDaysAgo", { count: DAYS });

  return (
    <div className={styles.container}>
      {services.map(svc => (
        <ServiceUptimeRow key={svc.name} svc={svc} daysLabel={daysLabel} />
      ))}
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={styles.legendSwatch} style={{ background: "#1D9E75" }} />
          100%
        </span>
        <span className={styles.legendItem}>
          <span className={styles.legendSwatch} style={{ background: "#BA7517" }} />
          90–99%
        </span>
        <span className={styles.legendItem}>
          <span className={styles.legendSwatch} style={{ background: "#D4537E" }} />
          {"<90%"}
        </span>
        <span className={styles.legendItem}>
          <span className={styles.legendSwatch} style={{ background: "var(--color-ink-400)" }} />
          {t("status.uptimeNoData")}
        </span>
      </div>
    </div>
  );
}
