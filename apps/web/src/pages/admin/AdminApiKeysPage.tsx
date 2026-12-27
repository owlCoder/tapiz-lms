import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Ban, Button, ConfirmDialog, EmptyState, FileText, Key, Panel, Plus } from "@tapizlabs/ui";
import { ApiKeyFormDialog, ApiKeyRow, ApiKeyUsageDialog, CreatedApiKeyDialog, useApiKeys, type ApiKey } from "../../features/integrations";
import { useAuth } from "../../features/auth";
import { ScreenTitle } from "../../shared/components/ui/ScreenTitle";
import { ListSearchInput } from "../../shared/components/ui/ListSearchInput";
import { StatTiles } from "../../shared/components/ui/StatTiles";
import { PageLoadingState } from "../../shared/components/ui/skeleton/PageLoadingState";

export default function AdminApiKeysPage() {
  const { t } = useTranslation("admin");
  const { user } = useAuth();
  const ownFacultyId = user?.role === "faculty_manager" ? (user.facultyId ?? null) : null;
  const apiKeys = useApiKeys();
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [showUsage, setShowUsage] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<ApiKey | null>(null);
  const [created, setCreated] = useState<{ apiKey: ApiKey; plaintextKey: string } | null>(null);

  const all = apiKeys.data ?? [];
  const query = search.trim().toLowerCase();
  const rows = query ? all.filter((k) => `${k.name} ${k.keyPrefix}`.toLowerCase().includes(query)) : all;
  const active = all.filter((key) => !key.revokedAt).length;

  return (
    <div className="flex flex-col gap-3 pb-6">
      <ScreenTitle title={t("apiKeys.title")} subtitle={t("apiKeys.subtitle", { count: all.length })}>
        <Button variant="secondary" icon={<FileText size={14} />} onClick={() => setShowUsage(true)}>
          {t("apiKeys.usageSection")}
        </Button>
        <Button variant="primary" icon={<Plus size={14} />} onClick={() => setCreating(true)}>
          {t("apiKeys.actions.create")}
        </Button>
      </ScreenTitle>

      {all.length > 0 ? (
        <StatTiles
          items={[
            { label: t("centerMetrics.apiKeys.total"), value: all.length },
            { label: t("centerMetrics.apiKeys.active"), value: active },
            { label: t("centerMetrics.apiKeys.revoked"), value: all.length - active },
            { label: t("centerMetrics.apiKeys.requests"), value: all.reduce((sum, key) => sum + key.requestCount, 0).toLocaleString() },
          ]}
        />
      ) : null}

      <div data-help="table" className="flex flex-col gap-3">
        {all.length > 5 ? <ListSearchInput value={search} onChange={setSearch} placeholder={t("apiKeys.searchPlaceholder")} /> : null}
        <Panel title={t("apiKeys.listSection")} icon={<Key size={16} />} count={rows.length}>
          {apiKeys.isLoading ? (
            <PageLoadingState size="compact" />
          ) : rows.length === 0 ? (
            <EmptyState size="compact" surface={false} icon={<Key size={20} />} title={t("apiKeys.empty")} description={t("apiKeys.info")} />
          ) : (
            <ul>
              {rows.map((key) => <ApiKeyRow key={key.id} apiKey={key} onRevoke={setRevokeTarget} />)}
            </ul>
          )}
        </Panel>
      </div>

      {showUsage ? <ApiKeyUsageDialog onClose={() => setShowUsage(false)} /> : null}

      {creating ? (
        <ApiKeyFormDialog
          ownFacultyId={ownFacultyId}
          saving={apiKeys.create.isPending}
          onClose={() => setCreating(false)}
          onSubmit={(payload) => apiKeys.create.mutate(payload, {
            onSuccess: (result) => {
              setCreating(false);
              setCreated(result);
            },
          })}
        />
      ) : null}

      {created ? <CreatedApiKeyDialog apiKey={created.apiKey} plaintextKey={created.plaintextKey} onClose={() => setCreated(null)} /> : null}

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
    </div>
  );
}
