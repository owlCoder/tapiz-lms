import styles from "./FormResponseStatsView.module.css";

export function FormResponseStatsSkeleton() {
  return (
    <div className={styles.skeletonGrid}>
      {[1, 2, 3].map((item) => <div key={item} className={styles.skeleton} />)}
    </div>
  );
}
