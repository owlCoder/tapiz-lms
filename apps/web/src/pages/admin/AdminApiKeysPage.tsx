import { ThemedPageHeader as PageHeader } from "@/shared/components/ui/ThemedPageHeader";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Ban, Button, ConfirmDialog, Copy, Eye, EyeOff, Key, Plus, SidePanel, X } from "@tapizlabs/ui";
import { AdminSearchInput, Field, InfoBanner, adminInputClass as inputClass } from "../../features/admin";
import { SectionHeader } from "../../features/dashboard";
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

  const [search, setSearch] = useState("");
  const [panelOpen, setPanelOpen] = useState(false);
  const [form, setForm] = useState<CreateApiKeyPayload>({ name: "", scopes: [] });
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null);
  const [created, setCreated] = useState<{ apiKey: ApiKey; plaintextKey: string } | null>(null);
  const [keyShown, setKeyShown] = useState(false);
  const [keyCopied, setKeyCopied] = useState(false);

  const rows = (apiKeys.data ?? []).filter((k) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [k.name, k.keyPrefix].some((v) => v.toLowerCase().includes(q));
  });

  const openCreate = () => {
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
        />

        <InfoBanner text={t("apiKeys.info")} />

        <section>
          <SectionHeader num="00" title={t("apiKeys.usageSection")} />
          <div className="mt-4 rounded-lg border border-border bg-ink-200 p-4 space-y-3">
            <p className="text-xs text-txt-3">{t("apiKeys.usage.intro")}</p>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-txt-4">{t("apiKeys.usage.authHeader")}</div>
              <pre className="rounded-lg overflow-x-auto border border-border bg-ink-300 px-3 py-2 font-mono text-[11px] text-txt-2">
Authorization: Bearer &lt;api_key&gt;
              </pre>
            </div>
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-txt-4">{t("apiKeys.usage.endpoints")}</div>
              <div className="rounded-lg divide-y divide-border border border-border bg-ink-300 overflow-hidden">
                {ALL_SCOPES.filter((s) => SCOPE_ENDPOINTS[s]).map((scope) => {
                  const ep = SCOPE_ENDPOINTS[scope]!;
                  return (
                    <div key={scope} className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:items-center sm:gap-4">
                      <span className="font-mono text-[11px] font-semibold text-txt-2 sm:w-32 sm:shrink-0">{scope}</span>
                      <span className="min-w-0 break-all font-mono text-[11px] text-txt-3">
                        <span className="text-primary-300">{ep.method}</span> {env.restApiUrl}{ep.path}{ep.params}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] text-txt-4">{t("apiKeys.usage.note")}</p>
          </div>
        </section>

        <section>
          <SectionHeader num="02" title={t("apiKeys.listSection")} />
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
                ].map((h) => <th key={h} className="px-3 py-2 text-[11px] font-semibold text-txt-4">{h}</th>)}</tr>
              </thead>
              <tbody>
                {apiKeys.isLoading ? (
                  <tr><td colSpan={7} className="px-3 py-8 text-center text-xs text-txt-4">{tc("common.loading")}</td></tr>
                ) : rows.map((k) => (
                  <tr key={k.id} className="border-b border-border last:border-b-0">
                    <td className="px-3 py-3 text-xs text-txt-1">{k.name}</td>
                    <td className="px-3 py-3 font-mono text-xs text-txt-3">{k.keyPrefix}...</td>
                    <td className="px-3 py-3 text-xs text-txt-3">{k.scopes.join(", ")}</td>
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
        icon={<Key size={18} />}
        closeLabel={tc("common.cancel")}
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
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t("apiKeys.form.namePlaceholder")}
              className={inputClass}
            />
          </Field>
          {!isFacultyManager && (
            <>
              <Field label={t("apiKeys.form.universityId")}>
                <input
                  type="number"
                  min={1}
                  value={form.universityId ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, universityId: e.target.value ? Number(e.target.value) : undefined, facultyId: undefined }))}
                  className={inputClass}
                />
              </Field>
              <Field label={t("apiKeys.form.facultyId")}>
                <input
                  type="number"
                  min={1}
                  value={form.facultyId ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, facultyId: e.target.value ? Number(e.target.value) : undefined, universityId: undefined }))}
                  className={inputClass}
                />
              </Field>
            </>
          )}
          <Field label={t("apiKeys.form.scopes")}>
            <div className="space-y-2">
              {ALL_SCOPES.map((scope) => {
                const checked = form.scopes.includes(scope);
                return (
                  <label
                    key={scope}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${checked ? "border-primary-300 bg-primary-300/5" : "border-border bg-ink-200 hover:border-primary-300/50"}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleScope(scope)}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-semibold text-txt-1">{scope}</div>
                      <div className="text-[11px] text-txt-4">{t(`apiKeys.form.scopeDescriptions.${scope.replace(":", "_")}`)}</div>
                    </div>
                  </label>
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
          icon={<Key size={18} />}
          closeLabel={tc("common.close")}
          footer={
            <Button variant="secondary" fullWidth icon={<X size={14} />} onClick={() => setCreated(null)}>
              {tc("common.close")}
            </Button>
          }
        >
          <div className="space-y-4">
            <InfoBanner text={t("apiKeys.createdWarning")} />
            <div className="rounded-lg min-w-0 space-y-1.5 border border-border bg-ink-300 px-4 py-3">
              <div className="text-[11px] font-semibold text-txt-4">{t("apiKeys.form.key")}</div>
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
                <div className="rounded-lg min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap border border-border bg-ink-200 px-3 py-2 font-mono text-[11px] text-txt-2">
                  {keyShown ? created.plaintextKey : `${created.plaintextKey.slice(0, 10)}${"•".repeat(20)}`}
                </div>
                <button
                  type="button"
                  onClick={() => setKeyShown((s) => !s)}
                  className="rounded-lg inline-flex h-9 w-full items-center justify-center border border-border bg-ink-200 text-txt-3 transition-colors hover:border-primary-300 hover:text-txt-1 sm:w-9 sm:shrink-0"
                  aria-label={keyShown ? "Hide value" : "Show value"}
                >
                  {keyShown ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button
                  type="button"
                  onClick={copyKey}
                  className="rounded-lg inline-flex h-9 w-full items-center justify-center gap-1.5 border border-border bg-ink-200 px-3 text-[11px] font-semibold text-txt-3 transition-colors hover:border-primary-300 hover:text-txt-1 sm:w-auto sm:shrink-0"
                >
                  <Copy size={13} />
                  {keyCopied ? tc("common.copied") : tc("common.copy")}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-txt-4">{t("apiKeys.usage.tryIt")}</div>
              <pre className="rounded-lg overflow-x-auto whitespace-pre-wrap wrap-break-word border border-border bg-ink-300 px-3 py-2 font-mono text-[11px] text-txt-2">
{`curl "${env.restApiUrl}${SCOPE_ENDPOINTS[created.apiKey.scopes[0]]?.path ?? "/integrations/v1/students"}${SCOPE_ENDPOINTS[created.apiKey.scopes[0]]?.params ?? "?subjectId=<id>"}" \\
  -H "Authorization: Bearer ${created.plaintextKey}"`}
              </pre>
              <p className="text-[11px] text-txt-4">{t("apiKeys.usage.note")}</p>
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
