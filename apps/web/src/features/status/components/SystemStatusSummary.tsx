import { Activity, Calendar, Database, FileText, HardDrive, Mail, Server, Table } from "@tapizlabs/ui";
import type { ReactNode } from "react";
import type { TFunction } from "i18next";
import type { SystemHealthComponent, SystemHealthStatusData } from "../models/SystemStatus";
import { StatusComponentCard } from "./StatusComponentCard";
import { useLanguage } from "../../../shared/hooks/useLanguage";
import { useSystemSnapshotStale } from "../hooks/useSystemSnapshotStale";

const COMPONENT_KEYS = ["api", "database", "cache", "email", "storage", "pdf", "excel", "calendar"] as const;
type ComponentKey = typeof COMPONENT_KEYS[number];

const ICONS: Record<ComponentKey, ReactNode> = {
  api: <Server size={21} />,
  database: <Database size={21} />,
  cache: <Activity size={21} />,
  email: <Mail size={21} />,
  storage: <HardDrive size={21} />,
  pdf: <FileText size={21} />,
  excel: <Table size={21} />,
  calendar: <Calendar size={21} />,
};

function unknownComponent(): SystemHealthComponent {
  return { status: "unknown", checkMode: "request", detailCode: "probe_failed" };
}

function componentText(t: TFunction, key: ComponentKey, field: "name" | "description" | "impact") {
  return t(`status.components.${key}.${field}`);
}

export function SystemStatusSummary({
  snapshot,
  isLoading,
  isError,
  mode,
  t,
}: {
  snapshot?: SystemHealthStatusData;
  isLoading: boolean;
  isError: boolean;
  mode: "overall" | "components";
  t: TFunction;
}) {
  const { language } = useLanguage();
  const locale = language === "sr-Cyrl" ? "sr-Cyrl-RS" : language === "hu" ? "hu-HU" : language === "fr" ? "fr-FR" : language === "en" ? "en-GB" : "sr-Latn-RS";
  const stale = useSystemSnapshotStale(snapshot);
  const components = snapshot?.components;
  const component = (key: ComponentKey): SystemHealthComponent => {
    if (isError) return key === "api" ? { status: "unavailable", checkMode: "request", detailCode: "service_unreachable" } : unknownComponent();
    if (stale || !components) return unknownComponent();
    return components[key];
  };

  if (mode === "overall") {
    const overall = isLoading ? "loading" : isError ? "outage" : stale ? "unknown" : snapshot?.overall ?? "unknown";
    const tone = overall === "operational" ? "is-up" : overall === "loading" || overall === "unknown" ? "is-neutral" : overall === "outage" ? "is-down" : "is-degraded";
    const icon = overall === "operational" ? <Activity size={24} /> : <Server size={24} />;
    const title = isLoading ? t("status.loading") : t(`status.overall.${overall}`);
    const description = isLoading
      ? t("status.checking")
      : isError
        ? t("status.apiUnavailableDescription")
        : stale
          ? t("status.staleDescription")
          : t(`status.overall.${overall}Description`);

    return (
      <div className="lp-status-health">
        <div className={`lp-status-overall ${tone} ${isLoading ? "is-loading" : ""}`} aria-live="polite">
          <div className="lp-status-overall-icon" aria-hidden="true">{icon}</div>
          <div>
            <strong>{title}</strong>
            <span>{description}</span>
          </div>
        </div>
        <p className="lp-status-checked">
          <Activity size={14} aria-hidden="true" />
          {snapshot && !isError ? t("status.checkedAt", { value: new Date(snapshot.checkedAt).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }) }) : t("status.checkedAtUnavailable")}
        </p>
      </div>
    );
  }

  const card = (key: ComponentKey) => (
    <StatusComponentCard
      key={key}
      icon={ICONS[key]}
      name={componentText(t, key, "name")}
      description={componentText(t, key, "description")}
      impact={componentText(t, key, "impact")}
      component={component(key)}
      statusLabel={t(`status.states.${component(key).status}`)}
    />
  );

  return (
    <>
      <div className="lp-status-section-label">{t("status.sections.core")}</div>
      <div className="lp-status-services">{COMPONENT_KEYS.slice(0, 3).map(card)}</div>
      <div className="lp-status-section-label">{t("status.sections.integrations")}</div>
      <div className="lp-status-services">{COMPONENT_KEYS.slice(3).map(card)}</div>
    </>
  );
}
