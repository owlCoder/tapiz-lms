import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button, Key, Plus, Switch, Wrench } from "@tapizlabs/ui";
import { ThemedPageHeader as PageHeader } from "../../shared/components/ui/ThemedPageHeader";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";
import { StatusBadge } from "../../shared/components/ui/feedback/StatusBadge";
import { SectionHeader } from "../../features/dashboard";
import { useAuth } from "../../features/auth";
import { useApiKeys } from "../../features/integrations";
import { useApiLifecycle } from "../../features/api-lifecycle";
import type { ApiContractStatus } from "@tapizlabs/sdk/api-lifecycle";

function iso(value: string) { return new Date(value).toISOString(); }
function dateLabel(value: string | null) { return value ? new Date(value).toLocaleDateString() : "-"; }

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

  const subscriptionsByKey = useMemo(() => new Map((lifecycle.subscriptions.data ?? []).map((s) => [`${s.apiKeyId}:${s.channel}`, s])), [lifecycle.subscriptions.data]);
  const create = () => lifecycle.create.mutate({ slug, version, status, releaseAt: iso(releaseAt), notes: notes || null }, { onSuccess: () => setFormOpen(false) });

  return (
    <div className="min-w-0 space-y-5">
      <PageHeader icon={<Wrench size={18} />} title={t("apiLifecycle.title")} subtitle={t("apiLifecycle.subtitle")} actions={isSuperAdmin ? <Button variant="primary" icon={<Plus size={14} />} onClick={() => setFormOpen((v) => !v)}>{t("apiLifecycle.actions.newVersion")}</Button> : undefined} />

      {formOpen && isSuperAdmin && <section className="rounded-lg border border-border bg-ink-200 p-4 space-y-3">
        <SectionHeader title={t("apiLifecycle.createTitle")} />
        <div className="grid gap-3 sm:grid-cols-2">
          <input className="rounded border border-border bg-ink-300 px-3 py-2 text-xs" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="slug" />
          <input className="rounded border border-border bg-ink-300 px-3 py-2 text-xs" value={version} onChange={(e) => setVersion(e.target.value)} placeholder="v1" />
          <select className="rounded border border-border bg-ink-300 px-3 py-2 text-xs" value={status} onChange={(e) => setStatus(e.target.value as ApiContractStatus)}><option value="current">current</option><option value="deprecated">deprecated</option><option value="sunset">sunset</option></select>
          <input type="datetime-local" className="rounded border border-border bg-ink-300 px-3 py-2 text-xs" value={releaseAt} onChange={(e) => setReleaseAt(e.target.value)} />
          <textarea className="sm:col-span-2 rounded border border-border bg-ink-300 px-3 py-2 text-xs" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t("apiLifecycle.notesPlaceholder")} />
        </div>
        <Button onClick={create} loading={lifecycle.create.isPending} disabled={!releaseAt || !slug || !version}>{t("apiLifecycle.actions.publish")}</Button>
      </section>}

      <section>
        <SectionHeader title={t("apiLifecycle.timeline")} />
        {lifecycle.isLoading ? <PageLoadingState size="compact" /> : lifecycle.isError ? <p className="py-8 text-sm text-danger-300">{t("apiLifecycle.error")}</p> : (lifecycle.data ?? []).length === 0 ? <p className="py-8 text-sm text-txt-4">{t("apiLifecycle.empty")}</p> : <div className="mt-3 space-y-3">{(lifecycle.data ?? []).map((item) => <article key={item.id} className="rounded-lg border border-border bg-ink-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><div><span className="font-mono text-sm text-txt-1">{item.slug}/{item.version}</span><span className="ml-2 text-xs text-txt-4">{dateLabel(item.releaseAt)}</span></div><StatusBadge variant={item.status === "current" ? "active" : item.status === "deprecated" ? "warning" : "danger"} label={item.status} /></div><p className="mt-2 text-xs text-txt-3">{item.notes || t("apiLifecycle.noNotes")}</p><div className="mt-3 space-y-2">{(item.changes ?? []).map((change) => <div key={change.id} className="rounded border border-border/60 bg-ink-300 px-3 py-2 text-xs"><span className="font-mono text-primary-300">{change.path}{change.field ? `#${change.field}` : ""}</span> · {change.summary}{change.breaking ? <span className="ml-2 text-danger-300">{t("apiLifecycle.breaking")}</span> : null}</div>)}</div></article>)}</div>}
      </section>

      {scope && <section><SectionHeader title={t("apiLifecycle.subscriptions")} /><div className="mt-3 rounded-lg border border-border bg-ink-200 divide-y divide-border">{(keys.data ?? []).map((key) => { const sub = subscriptionsByKey.get(`${key.id}:in_app`); return <div key={key.id} className="flex items-center justify-between gap-3 px-4 py-3"><div><div className="text-xs text-txt-1">{key.name}</div><div className="font-mono text-2xs text-txt-4">{key.keyPrefix}...</div></div><Switch checked={sub?.active ?? false} onChange={() => lifecycle.updateSubscription.mutate({ scope, input: { apiKeyId: key.id, channel: "in_app", active: !(sub?.active ?? false) } })} label={t("apiLifecycle.inApp")}/></div>})}</div></section>}
      {!scope && !isSuperAdmin ? <p className="text-sm text-txt-4">{t("apiLifecycle.noScope")}</p> : null}
      <div className="text-2xs text-txt-4"><Key size={12} className="mr-1 inline" />{t("apiLifecycle.unchangedBehavior")}</div>
    </div>
  );
}
