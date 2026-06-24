import { useTranslation } from "react-i18next";
import styles from "./FormResponseStatsView.module.css";

export function FormResponseStatsEmptyState() {
  const { t } = useTranslation("forms");
  return <p className={styles.empty}>{t("statsView.empty")}</p>;
}
