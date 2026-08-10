import { PageLoadingState } from "@/shared/components/ui/skeleton/PageLoadingState";
import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Ban, Button, ConfirmDialog, Copy, Eye, EyeOff, Input, Key, Plus, Select, SidePanel, Switch, X } from "@tapizlabs/ui";
import { AdminSearchInput, Field, InfoBanner } from "../../features/admin";
import { useFacultiesByUniversity, useUniversities } from "../../features/admin";
import { SectionHeader, Sparkline, TileDoodle } from "../../features/dashboard";
import { StatusBadge } from "../../shared/components/ui/feedback/StatusBadge";
import { useApiKeys, type ApiKey, type ApiKeyScope, type CreateApiKeyPayload } from "../../features/integrations";
import { useAuth } from "../../features/auth";
import { PlanGate } from "../../features/plan";
import { env } from "../../lib/env";

const ALL_SCOPES: ApiKeyScope[] = ["grades:read", "students:read", "attendance:read"];

// Which /integrations/v1/* endpoint each scope unlocks, and the query params it needs - shown
// to the admin right after creating a key so they know how to hand it to the external system.
const SCOPE_ENDPOINTS: Record<ApiKeyScope, { method: string; path: string; params: string } | null> = {
  "grades:read": { method: "GET", path: "/integrations/v1/grades", params: "?subjectId=<id>&studentId=<id>" },
  "students:read": { method: "GET", path: "/integrations/v1/students", params: "?subjectId=<id>" },
  "attendance:read": null, // scope reserved, no endpoint implemented yet
};

function formatDate(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

export default function AdminApiKeysPage() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const { user } = useAuth();
  const isFacultyManager = user?.role === "faculty_manager";
  const apiKeys = useApiKeys();
  const { data: universities = [], isLoading: universitiesLoading } = useUniversities(!isFacultyManager);

  const [search, setSearch] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [form, setForm] = useState<CreateApiKeyPayload>({ name: "", scopes: [] });
  const [scopeUniversityId, setScopeUniversityId] = useState<number | undefined>();
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null);
  const [created, setCreated] = useState<{ apiKey: ApiKey; plaintextKey: string } | null>(null);
  const [keyShown, setKeyShown] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);
  const { data: faculties = [], isLoading: facultiesLoading } = useFacultiesByUniversity(scopeUniversityId ?? null);

  const rows = (apiKeys.data ?? []).filter((k) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [k.name, k.keyPrefix].some((v) => v.toLowerCase().includes(q));
  });
  const totalRequests = rows.reduce((sum, key) => sum + key.requestCount, 0);
  const activeKeys = rows.filter((key) => !key.revokedAt).length;
  const revokedKeys = rows.filter((key) => Boolean(key.revokedAt)).length;
  const metricPoints = (value: number) => [0, Math.round(value * 0.35), Math.round(value * 0.7), value];
  const metrics = [
    { label: t("centerMetrics.apiKeys.total", { defaultValue: "Total keys" }), value: rows.length, hint: t("centerMetrics.apiKeys.totalHint", { defaultValue: "Visible in this scope" }), spark: metricPoints(rows.length), icon: <Key /> },
    { label: t("centerMetrics.apiKeys.active", { defaultValue: "Active" }), value: activeKeys, hint: t("centerMetrics.apiKeys.activeHint", { defaultValue: "Ready for integrations" }), spark: metricPoints(activeKeys), icon: <Eye /> },
    { label: t("centerMetrics.apiKeys.revoked", { defaultValue: "Revoked" }), value: revokedKeys, hint: t("centerMetrics.apiKeys.revokedHint", { defaultValue: "No longer accepted" }), spark: metricPoints(revokedKeys), icon: <Ban /> },
    { label: t("centerMetrics.apiKeys.requests", { defaultValue: "Requests" }), value: totalRequests.toLocaleString(), hint: t("centerMetrics.apiKeys.requestsHint", { defaultValue: "Recorded usage" }), spark: metricPoints(totalRequests), icon: <Copy /> },
  ];

  const openCreate = () => {
    setScopeUniversityId(undefined);
    setForm(isFacultyManager && user?.facultyId ? { name: "", scopes: [], facultyId: user.facultyId } : { name: "", scopes: [] });
    setPanelOpen(true);
  };

  const toggleScope = (scope: ApiKeyScope) => {
    setForm((f) => ({
      ...f,
      scopes: f.scopes.includes(scope) ? f.scopes.filter((s) => s !== scope) : [...f.scopes, scope],
    }));
  };

  const submit = () => {
    apiKeys.create.mutate(form, {
      onSuccess: (result) => {
        setPanelOpen(false);
        setCreated(result);
        setKeyShown(false);
        setKeyCopied(false);
      },
    });
  };

  const copyKey = () => {
    if (!created) return;
    navigator.clipboard?.writeText(created.plaintextKey);
    setKeyCopied(true);
  };

  const content = (
    <>
      <div className="min-w-0 space-y-5">
        <PageHeader
          icon={<Key size={18} />}
          title={t("apiKeys.title")}
          subtitle={t("apiKeys.subtitle", { count: apiKeys.data?.length ?? 0 })}
          actions={
            <Button variant="primary" icon={<Plus size={14} />} onClick={openCreate}>
              {t("apiKeys.actions.create")}
            </Button>
          }
          aside={<InfoBanner text={t("apiKeys.info")} />}
        />

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {metrics.map(({ label, value, hint, spark, icon }) => (
            <article key={String(label)} className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-ink-200 p-4 shadow-sm">
              <TileDoodle icon={icon} position="top-right" />
              <div className="text-2xs font-semibold uppercase tracking-wide text-txt-4">{label}</div>
              <div className="mt-2 text-2xl font-semibold text-txt-1">{value}</div>
              <div className="mt-3 flex items-end justify-between gap-3"><div className="text-2xs text-txt-4">{hint}</div><Sparkline data={spark} color="var(--color-primary-300)" /></div>
            </article>
          ))}
        </div>

        <section>
          <SectionHeader title={t("apiKeys.usageSection")} />
          <div className="mt-4 rounded-lg border border-border bg-ink-200 p-4 space-y-3">
            <p className="text-xs text-txt-3">{t("apiKeys.usage.intro")}</p>
            <div className="space-y-2">
              <div className="text-2xs font-semibold text-txt-4">{t("apiKeys.usage.authHeader")}</div>
              <pre className="rounded-lg overflow-x-auto border border-border bg-ink-300 px-3 py-2 font-mono text-2xs text-txt-2">
Authorization: Bearer &lt;api_key&gt;
              </pre>
            </div>
            <div className="space-y-2">
              <div className="text-2xs font-semibold text-txt-4">{t("apiKeys.usage.endpoints")}</div>
              <div className="rounded-lg divide-y divide-border border border-border bg-ink-300 overflow-hidden">
                {ALL_SCOPES.filter((s) => SCOPE_ENDPOINTS[s]).map((scope) => {
                  const ep = SCOPE_ENDPOINTS[scope]!;
                  return (
                    <div key={scope} className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:gap-4">
                      <span className="font-mono text-2xs font-semibold text-txt-2 sm:w-32 sm:shrink-0">{scope}</span>
                      <span className="min-w-0 break-all font-mono text-2xs text-txt-3">
                        <span className="text-primary-300">{ep.method}</span> {env.restApiUrl}{ep.path}{ep.params}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-2xs text-txt-4">{t("apiKeys.usage.note")}</p>
          </div>
        </section>

        <section>
          <SectionHeader title={t("apiKeys.listSection")} />
          <div className="mt-4 mb-4 max-w-full sm:max-w-95">
            <AdminSearchInput
              value={search}
              onChange={setSearch}
              placeholder={t("apiKeys.searchPlaceholder")}
              width={380}
            />
          </div>
          <div className="rounded-lg max-w-full overflow-hidden border border-border bg-ink-200">
          <div className="overflow-x-auto">
            <table className="min-w-190 w-full text-left border-collapse">
              <thead className="bg-ink-300 border-b border-border">
                <tr>{[
                  t("apiKeys.columns.name"),
                  t("apiKeys.columns.prefix"),
                  t("apiKeys.columns.scopes"),
                  t("apiKeys.columns.requests"),
                  t("apiKeys.columns.lastUsed"),
                  t("apiKeys.columns.status"),
                  t("apiKeys.columns.actions"),
                ].map((h) => <th key={h} className="px-3 py-2 text-2xs font-semibold text-txt-4">{h}</th>)}</tr>
              </thead>
              <tbody>
                {apiKeys.isLoading ? (
                  <tr><td colSpan={7}><PageLoadingState size="compact" /></td></tr>
                ) : rows.map((k) => (
                  <tr key={k.id} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-3 text-xs text-txt-1">{k.name}</td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-3">{k.keyPrefix}...</td>
                    <td className="px-3 py-3 text-xs text-txt-3"><div className="flex flex-wrap gap-1">{k.scopes.map((scope) => <span key={scope} className="rounded-md border border-primary-300/20 bg-primary-300/5 px-1.5 py-0.5 font-mono text-2xs text-primary-200">{scope}</span>)}</div></td>
                    <td className="px-3 py-3 text-xs text-txt-3">{k.requestCount.toLocaleString()}</td>
                    <td className="px-3 py-3 text-xs text-txt-3">{formatDate(k.lastUsedAt)}</td>
                    <td className="px-3 py-3 text-xs">
                      <StatusBadge variant={k.revokedAt ? "danger" : "active"} label={t(k.revokedAt ? "apiKeys.status.revoked" : "apiKeys.status.active")} />
                    </td>
                    <td className="px-3 py-3">
                      {!k.revokedAt && (
                        <Button variant="secondary" size="sm" icon={<Ban size={12} />} onClick={() => setRevokeTarget(k)}>
                          {t("apiKeys.actions.revoke")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
                {!apiKeys.isLoading && rows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-3 py-10 text-center text-xs text-txt-4">
                      <Key size={22} className="mx-auto mb-2 opacity-40" />
                      {t("apiKeys.empty")}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          </div>
        </section>
      </div>

      <SidePanel
        isOpen={panelOpen}
        onClose={() => setPanelOpen(false)}
        title={t("apiKeys.createSection")}
        subtitle={t("apiKeys.createSectionSubtitle")}
        icon={<Key size={18} />}
        closeLabel={tc("common.cancel")}
        showCloseButton={false}
        footer={
          <div className="flex gap-2">
            <Button
              fullWidth
              icon={<Key size={14} />}
              onClick={submit}
              loading={apiKeys.create.isPending}
              disabled={!form.name.trim() || form.scopes.length === 0 || (!isFacultyManager && !form.universityId && !form.facultyId)}
            >
              {t("apiKeys.actions.create")}
            </Button>
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => setPanelOpen(false)}>
              {tc("common.cancel")}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label={t("apiKeys.form.name")}>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t("apiKeys.form.namePlaceholder")}
            />
          </Field>
          {!isFacultyManager && (
            <>
              <Field label={t("dataQuality.universityLabel")}>
                <Select className="w-full" value={String(scopeUniversityId ?? "")} onChange={(e) => {
                  const next = e.target.value ? Number(e.target.value) : undefined;
                  setScopeUniversityId(next);
                  setForm((f) => ({ ...f, universityId: next, facultyId: undefined }));
                }} disabled={universitiesLoading}>
                  <option value="">{universitiesLoading ? t("dataQuality.loadingUniversities") : t("dataQuality.chooseUniversity")}</option>
                  {universities.map((item) => <option key={item.id} value={item.id}>{item.name}{item.shortName ? ` · ${item.shortName}` : ""}</option>)}
                </Select>
              </Field>
              <Field label={t("dataQuality.facultyLabel")}>
                <Select className="w-full" value={String(form.facultyId ?? "")} onChange={(e) => {
                  const next = e.target.value ? Number(e.target.value) : undefined;
                  setForm((f) => ({ ...f, facultyId: next, universityId: next ? undefined : scopeUniversityId }));
                }} disabled={!scopeUniversityId || facultiesLoading || faculties.length === 0}>
                  <option value="">{!scopeUniversityId ? t("dataQuality.chooseUniversityFirst") : facultiesLoading ? t("dataQuality.loadingFaculties") : faculties.length === 0 ? t("dataQuality.noFaculties") : t("dataQuality.allFaculties")}</option>
                  {faculties.map((item) => <option key={item.id} value={item.id}>{item.name}{item.shortName ? ` · ${item.shortName}` : ""}</option>)}
                </Select>
              </Field>
            </>
          )}
          <Field label={t("apiKeys.form.scopes")}>
            <div className="space-y-2">
              {ALL_SCOPES.map((scope) => {
                const checked = form.scopes.includes(scope);
                return (
                  <div
                    key={scope}
                    className={`rounded-lg border px-3 py-2.5 transition-colors ${checked ? "border-primary-300 bg-primary-300/5" : "border-border bg-ink-200"}`}
                  >
                    <Switch
                      checked={checked}
                      onChange={() => toggleScope(scope)}
                      label={<span className="font-mono text-2xs font-semibold">{scope}</span>}
                      description={t(`apiKeys.form.scopeDescriptions.${scope.replace(":", "_")}`)}
                    />
                  </div>
                );
              })}
            </div>
          </Field>
        </div>
      </SidePanel>

      {created && (
        <SidePanel
          isOpen
          onClose={() => setCreated(null)}
          title={t("apiKeys.createdSection")}
          subtitle={t("apiKeys.createdSectionSubtitle")}
          icon={<Key size={18} />}
          closeLabel={tc("common.close")}
          showCloseButton={false}
          footer={
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => setCreated(null)}>
              {tc("common.close")}
            </Button>
          }
        >
          <div className="space-y-4">
            <InfoBanner text={t("apiKeys.createdWarning")} />
            <div className="rounded-lg min-w-0 space-y-1.5 border border-border/60 bg-ink-300 px-4 py-3">
              <div className="text-2xs font-semibold text-txt-4">{t("apiKeys.form.key")}</div>
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                <div className="rounded-lg min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap border border-border/60 bg-ink-200 px-3 py-2 font-mono text-2xs text-txt-2">
                  {keyShown ? created.plaintextKey : `${created.plaintextKey.slice(0, 10)}${"•".repeat(20)}`}
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setKeyShown((s) => !s)}
                  className="w-full sm:w-9 sm:shrink-0"
                  title={keyShown ? "Hide value" : "Show value"}
                  icon={keyShown ? <EyeOff size={15} /> : <Eye size={15} />}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={copyKey}
                  className="w-full sm:w-auto sm:shrink-0"
                  icon={<Copy size={13} />}
                >
                  {keyCopied ? tc("common.copied") : tc("common.copy")}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-2xs font-semibold text-txt-4">{t("apiKeys.usage.tryIt")}</div>
              <pre className="rounded-lg overflow-x-auto whitespace-pre-wrap wrap-break-word border border-border/60 bg-ink-300 px-3 py-2 font-mono text-2xs text-txt-2">
{`curl "${env.restApiUrl}${SCOPE_ENDPOINTS[created.apiKey.scopes[0]]?.path ?? "/integrations/v1/students"}${SCOPE_ENDPOINTS[created.apiKey.scopes[0]]?.params ?? "?subjectId=<id>"}" \\
  -H "Authorization: Bearer ${created.plaintextKey}"`}
              </pre>
              <p className="text-2xs text-txt-4">{t("apiKeys.usage.note")}</p>
            </div>
          </div>
        </SidePanel>
      )}

      {revokeTarget && (
        <ConfirmDialog
          title={t("apiKeys.revokeTitle")}
          description={t("apiKeys.revokeDesc", { name: revokeTarget.name })}
          confirmLabel={t("apiKeys.actions.revoke")}
          loading={apiKeys.revoke.isPending}
          onConfirm={() => apiKeys.revoke.mutate(revokeTarget.id, { onSuccess: () => setRevokeTarget(null) })}
          onCancel={() => setRevokeTarget(null)}
          icon={<Ban size={16} />}
          danger
        />
      )}
    </>
  );

  // Super-admin is never plan-gated (this page's own account has no institution/plan of its own);
  // only the faculty-manager view is gated behind the api_keys feature.
  if (isFacultyManager) {
    return <PlanGate feature="api_keys">{content}</PlanGate>;
  }
  return content;
}
