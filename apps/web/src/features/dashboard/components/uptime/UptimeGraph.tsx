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
}

function dayColor(pct: number | null): string {
  if (pct === null) return "var(--color-ink-400)";
  if (pct >= 99) return "#1D9E75";
  if (pct >= 90) return "#BA7517";
  return "#D4537E";
}

function UptimeDot({ day }: { day: UptimeDay }) {
  const [tooltip, setTooltip] = useState(false);
  return (
    <div
      className={styles.dot}
      style={{ background: dayColor(day.uptimePercentage) }}
      onMouseEnter={() => setTooltip(true)}
      onMouseLeave={() => setTooltip(false)}
    >
      {tooltip && (
        <div className={styles.tooltip}>
          <div className={styles.tooltipDate}>{day.date}</div>
          <div>{day.uptimePercentage !== null ? `${day.uptimePercentage}%` : "—"}</div>
          {day.avgResponseMs !== null && <div>{day.avgResponseMs}ms</div>}
        </div>
      )}
    </div>
  );
}

export function UptimeGraph() {
  const { t } = useTranslation("misc");
  const [services, setServices] = useState<UptimeService[] | null>(null);

  useEffect(() => {
    fetch(`${env.VITE_API_URL}/status/uptime?days=30`)
      .then(r => r.ok ? r.json() as Promise<{ services: UptimeService[] }> : Promise.reject())
      .then(d => setServices(d.services))
      .catch(() => setServices([]));
  }, []);

  if (services === null) return null;
  if (services.length === 0) return (
    <div className={styles.container}>
      <p style={{ fontSize: "0.8125rem", color: "var(--color-txt-4)", padding: "0.5rem 0" }}>
        {t("status.uptimeNoData")}
      </p>
    </div>
  );

  return (
    <div className={styles.container}>
      {services.map(svc => (
        <div key={svc.name} className={styles.row}>
          <div className={styles.name}>{svc.name}</div>
          <div className={styles.dots}>
            {svc.days.map(d => <UptimeDot key={d.date} day={d} />)}
          </div>
        </div>
      ))}
      <div className={styles.legend}>
        <span className={styles.legendItem}><span className={styles.legendDot} style={{ background: "#1D9E75" }} />100%</span>
        <span className={styles.legendItem}><span className={styles.legendDot} style={{ background: "#BA7517" }} />90–99%</span>
        <span className={styles.legendItem}><span className={styles.legendDot} style={{ background: "#D4537E" }} />{"<90%"}</span>
        <span className={styles.legendItem}><span className={styles.legendDot} style={{ background: "var(--color-ink-400)" }} />{t("status.uptimeNoData")}</span>
      </div>
    </div>
  );
}
