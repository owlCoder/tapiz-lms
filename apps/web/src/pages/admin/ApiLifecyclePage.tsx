import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Key, Plus, RefreshCw, Switch, Wrench } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { StatusBadge } from "../../shared/components/ui/feedback/StatusBadge";
import { SectionHeader, Sparkline, TileDoodle } from "../../features/dashboard";
import { useAuth } from "../../features/auth";
import { useApiKeys } from "../../features/integrations";
import { useApiLifecycle } from "../../features/api-lifecycle";
import type { ApiContractStatus } from "@tapizlabs/sdk/api-lifecycle";

function iso(value: string) { return new Date(value).toISOString(); }
function dateLabel(value?: string | null) { return value ? new Date(value).toLocaleDateString() : "-"; }

export default function ApiLifecyclePage() {
  const { t } = useTranslation("admin");
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "super_admin";
  const scope = user?.role === "faculty_manager" && user.facultyId ? { facultyId: user.facultyId } : undefined;
  const lifecycle = useApiLifecycle(scope);
  const keys = useApiKeys();
  const [formOpen, setFormOpen] = useState(false);
  const [slug, setSlug] = useState("integrations");
  const [version, setVersion] = useState("v1");
  const [status, setStatus] = useState<ApiContractStatus>("current");
  const [releaseAt, setReleaseAt] = useState("");
  const [notes, setNotes] = useState("");
  const versions = lifecycle.data ?? [];
  const subscriptionsByKey = useMemo(() => new Map((lifecycle.subscriptions.data ?? []).map((s) => [`${s.apiKeyId}:${s.channel}`, s])), [lifecycle.subscriptions.data]);
  const statusCount = (value: ApiContractStatus) => versions.filter((item) => item.status === value).length;
  const breakingChanges = versions.reduce((count, item) => count + (item.changes ?? []).filter((change) => change.breaking).length, 0);
  const metricPoints = (value: number) => [0, Math.round(value * 0.35), Math.round(value * 0.7), value];
  const metrics = [
    { label: t("centerMetrics.apiLifecycle.versions", { defaultValue: "Versions" }), value: versions.length, hint: t("centerMetrics.apiLifecycle.versionsHint", { defaultValue: "Published contracts" }), spark: metricPoints(versions.length), icon: <Wrench /> },
    { label: t("centerMetrics.apiLifecycle.current", { defaultValue: "Current" }), value: statusCount("current"), hint: t("centerMetrics.apiLifecycle.currentHint", { defaultValue: "Recommended for new clients" }), spark: metricPoints(statusCount("current")), icon: <Key /> },
    { label: t("centerMetrics.apiLifecycle.deprecated", { defaultValue: "Deprecated" }), value: statusCount("deprecated"), hint: t("centerMetrics.apiLifecycle.deprecatedHint", { defaultValue: "Migration recommended" }), spark: metricPoints(statusCount("deprecated")), icon: <RefreshCw /> },
    { label: t("centerMetrics.apiLifecycle.breaking", { defaultValue: "Breaking changes" }), value: breakingChanges, hint: t("centerMetrics.apiLifecycle.breakingHint", { defaultValue: "Review migration notes" }), spark: metricPoints(breakingChanges), icon: <Plus /> },
  ];
  const create = () => lifecycle.create.mutate({ slug, version, status, releaseAt: iso(releaseAt), notes: notes || null }, { onSuccess: () => setFormOpen(false) });

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader icon={<Wrench size={18} />} title={t("apiLifecycle.title")} subtitle={t("apiLifecycle.subtitle")} actions={isSuperAdmin ? <Button variant="primary" icon={<Plus size={14} />} onClick={() => setFormOpen((v) => !v)}>{t("apiLifecycle.actions.newVersion")}</Button> : undefined} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ label, value, hint, spark, icon }) => <article key={String(label)} className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-4 shadow-sm"><TileDoodle icon={icon} position="top-right" /><div className="text-2xs font-semibold uppercase tracking-wide text-txt-4">{label}</div><div className="mt-2 text-2xl font-semibold text-txt-1">{value}</div><div className="mt-3 flex items-end justify-between gap-3"><div className="text-2xs text-txt-4">{hint}</div><Sparkline data={spark} color="var(--color-primary-300)" /></div></article>)}
      </div>

      {formOpen && isSuperAdmin && <section className="rounded-2xl border border-border/70 bg-ink-200 p-4 shadow-sm space-y-3">
        <SectionHeader title={t("apiLifecycle.createTitle")} />
        <div className="grid gap-3 sm:grid-cols-2">
          <input aria-label="API slug" className="rounded-lg border border-border bg-ink-300 px-3 py-2 text-xs" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug" />
          <input aria-label="API version" className="rounded-lg border border-border bg-ink-300 px-3 py-2 text-xs" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="v1" />
          <select aria-label="Status" className="rounded-lg border border-border bg-ink-300 px-3 py-2 text-xs" value={status} onChange={(e) => setStatus(e.target.value as ApiContractStatus)}><option value="current">current</option><option value="deprecated">deprecated</option><option value="sunset">sunset</option></select>
          <input aria-label="Release date" type="datetime-local" className="rounded-lg border border-border bg-ink-300 px-3 py-2 text-xs" value={releaseAt} onChange={(e) => setReleaseAt(e.target.value)} />
          <textarea aria-label="Release notes" className="sm:col-span-2 rounded-lg border border-border bg-ink-300 px-3 py-2 text-xs" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("apiLifecycle.notesPlaceholder")} />
        </div>
        <Button onClick={create} loading={lifecycle.create.isPending} disabled={!releaseAt || !slug || !version}>{t("apiLifecycle.actions.publish")}</Button>
      </section>}

      <section>
        <SectionHeader title={t("apiLifecycle.timeline")} />
        {lifecycle.isLoading ? <PageLoadingState size="compact" /> : lifecycle.isError ? <p className="py-8 text-sm text-danger-300">{t("apiLifecycle.error")}</p> : versions.length === 0 ? <p className="py-8 text-sm text-txt-4">{t("apiLifecycle.empty")}</p> : <div className="mt-3 space-y-3">{versions.map((item) => <article key={item.id} className="rounded-2xl border border-border/70 bg-ink-200 p-4 shadow-sm"><div className="flex gap-3"><div className={`w-1 shrink-0 rounded-full ${item.status === "current" ? "bg-primary-300" : item.status === "deprecated" ? "bg-warning-300" : "bg-danger-300"}`} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><div><span className="font-mono text-sm font-semibold text-txt-1">{item.slug}/{item.version}</span><span className="ml-2 text-xs text-txt-4">· {dateLabel(item.releaseAt)}</span></div><StatusBadge variant={item.status === "current" ? "active" : item.status === "deprecated" ? "warning" : "danger"} label={item.status} /></div><p className="mt-2 text-xs text-txt-3">{item.notes || t("apiLifecycle.noNotes")}</p><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-2xs text-txt-4"><span>{t("centerMetrics.apiLifecycle.deprecationDate", { defaultValue: "Deprecation" })}: {dateLabel(item.deprecationAt)}</span><span>{t("centerMetrics.apiLifecycle.sunsetDate", { defaultValue: "Sunset" })}: {dateLabel(item.sunsetAt)}</span>{item.migrationUrl ? <a className="text-primary-200 hover:underline" href={item.migrationUrl} target="_blank" rel="noreferrer">{t("centerMetrics.apiLifecycle.migrationGuide", { defaultValue: "Migration guide" })}</a> : null}</div><div className="mt-3 space-y-2">{(item.changes ?? []).map((change) => <div key={change.id} className="rounded-lg border border-border/60 bg-ink-300 px-3 py-2 text-xs"><div><span className="font-mono text-primary-300">{change.path}{change.field ? `#${change.field}` : ""}</span>{change.breaking ? <span className="ml-2 rounded bg-danger-300/10 px-1.5 py-0.5 text-2xs font-semibold uppercase text-danger-300">{t("apiLifecycle.breaking")}</span> : null}</div><div className="mt-1 text-txt-3">{change.summary}</div>{change.migrationNotes ? <div className="mt-1 text-2xs text-txt-4">{change.migrationNotes}</div> : null}</div>)}</div></div></div></article>)}</div>}
      </section>

      {scope && <section><SectionHeader title={t("apiLifecycle.subscriptions")} /><div className="mt-3 overflow-hidden rounded-2xl border border-border bg-ink-200 divide-y divide-border">{(keys.data ?? []).map((key) => { const sub = subscriptionsByKey.get(`${key.id}:in_app`); return <div key={key.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><div className="text-xs text-txt-1">{key.name}</div><div className="font-mono text-2xs text-txt-4">{key.keyPrefix}...</div></div><Switch checked={sub?.active ?? false} onChange={() => lifecycle.updateSubscription.mutate({ scope, input: { apiKeyId: key.id, channel: "in_app", active: !(sub?.active ?? false) } })} label={t("apiLifecycle.inApp")} /></div>; })}</div></section>}
      {!scope && !isSuperAdmin ? <p className="text-sm text-txt-4">{t("apiLifecycle.noScope")}</p> : null}
      <div className="text-2xs text-txt-4"><Key size={12} className="mr-1 inline" />{t("apiLifecycle.unchangedBehavior")}</div>
    </div>
  );
}
