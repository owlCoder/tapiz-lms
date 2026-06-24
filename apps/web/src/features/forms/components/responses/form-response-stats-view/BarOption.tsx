import styles from "./FormResponseStatsView.module.css";
import type { BarOptionProps } from "./types";

export function BarOption({ text, count, percentage, color }: BarOptionProps) {
  return (
    <div className={styles.barRow}>
      <div className={styles.barLabel}>{text}</div>
      <div className={styles.barTrack}>
        <div className={styles.barFill} style={{ width: `${percentage}%`, backgroundColor: color }} />
      </div>
      <div className={styles.barMeta}>
        <span className={styles.barCount}>{count}</span>
        <span className={styles.barPct}>{percentage}%</span>
      </div>
    </div>
  );
}
