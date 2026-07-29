import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Button, Calendar, Clock, ConfirmDialog, Link2, RefreshCw, Skeleton, WarningTriangle, X } from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { formatDate } from "../../../utils/date";
import { useOAuthConnections, useRevokeOAuthConnection } from "../hooks/useOAuthConnections";
import { EcosystemLogoMark, type LogoMarkVariant } from "../../../shared/components/ui/EcosystemLogoMark";
import type { OAuthConnectionDto } from "@tapizlabs/sdk/contracts";

// OAuth `client_id` values are configured server-side (OAUTH_CLIENTS) and don't
// always match the product's repo/domain name 1:1 (e.g. "tapiz-specgen").
const CLIENT_ID_TO_LOGO_VARIANT: Record<string, LogoMarkVariant> = {
  "tapiz-boards": "boards",
  "tapiz-whiteboard": "whiteboard",
  "tapiz-specs": "specs",
  "tapiz-specgen": "specs",
  "tapiz-specsgen": "specs",
  "tapiz-cloud-status": "cloud",
  "tapiz-playground": "playground",
  "tapiz-sentinel": "sentinel",
  "tapiz-pulse": "pulse",
  "tapiz-vault": "vault",
};

const CLIENT_ID_TO_NAME: Record<string, string> = {
  "tapiz-boards": "Tapiz Boards",
  "tapiz-whiteboard": "Tapiz Whiteboard",
  "tapiz-specs": "Tapiz Specs",
  "tapiz-specgen": "Tapiz SpecGen",
  "tapiz-specsgen": "Tapiz SpecsGen",
  "tapiz-cloud-status": "Tapiz Cloud Status",
  "tapiz-playground": "Tapiz Playground",
  "tapiz-sentinel": "Tapiz Sentinel",
  "tapiz-pulse": "Tapiz Pulse",
  "tapiz-vault": "Tapiz Vault",
};

export function ConnectedAppsSection() {
  const { t } = useNamespace("settings");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: connections, isLoading, isError, refetch } = useOAuthConnections();
  const { mutate: revoke, isPending: revoking } = useRevokeOAuthConnection();
  const [confirmTarget, setConfirmTarget] = useState<OAuthConnectionDto | null>(null);

  const handleRevoke = () => {
    if (!confirmTarget) return;
    revoke(confirmTarget.id, {
      onSuccess: () => {
        showToast(t("connectedApps.revokeSuccess"), true);
        setConfirmTarget(null);
      },
      onError: (err) => {
        showToast(resolveApiError(err, t("connectedApps.revokeError")), false);
        setConfirmTarget(null);
      },
    });
  };

  return (
    <div className="space-y-4">
      <section aria-label={t("connectedApps.title")}>
        {isLoading && (
          <div className="space-y-2">
            {[0, 1].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        )}

        {!isLoading && isError && (
          <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
            <WarningTriangle size={17} className="text-warn" />
            <p className="min-w-0 flex-1 text-xs-plus text-txt-3">{t("connectedApps.loadError")}</p>
            <Button variant="secondary" size="xs" icon={<RefreshCw size={13} />} onClick={() => void refetch()}>
              {t("notifications.retry")}
            </Button>
          </div>
        )}

        {!isLoading && !isError && (connections?.length ?? 0) === 0 && (
          <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-border-hi bg-ink-000/35 px-6 py-8 text-center">
            <span className="mb-3 grid size-10 place-items-center text-primary-300"><Link2 size={19} /></span>
            <p className="max-w-sm text-xs-plus leading-relaxed text-txt-3">{t("connectedApps.empty")}</p>
          </div>
        )}

        {!isLoading && !isError && (connections?.length ?? 0) > 0 && (
          <ul className="grid gap-3 lg:grid-cols-2">
            {connections!.map((conn) => {
              const logoVariant = CLIENT_ID_TO_LOGO_VARIANT[conn.clientId];
              return (
              <li
                key={conn.id}
                className="flex min-w-0 flex-col rounded-2xl border border-border-hi bg-ink-000/40 p-4 transition-[border-color,background-color] duration-150 hover:border-primary-300/25 hover:bg-ink-000/60 motion-reduce:transition-none"
              >
                <div className="flex items-center gap-3">
                  <div className="grid size-11 shrink-0 place-items-center rounded-xl border border-border/60 bg-ink-100 text-primary-300">
                    {logoVariant ? <EcosystemLogoMark variant={logoVariant} tone="mono" size={21} /> : <Link2 size={18} />}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-semibold text-txt-1">
                      {CLIENT_ID_TO_NAME[conn.clientId] ?? conn.clientId}
                    </div>
                    <div className="mt-1 text-xs text-txt-3">{t("connectedApps.accessLabel")}</div>
                  </div>
                </div>
                <dl className="mt-4 grid gap-2 border-y border-border/70 py-3 text-xs text-txt-2">
                    <div className="flex items-center gap-2">
                      <Calendar size={12} className="text-txt-3" />
                      <dt className="sr-only">{t("connectedApps.connectedDateLabel")}</dt>
                      <dd>{t("connectedApps.connectedSince", { date: formatDate(conn.createdAt) })}</dd>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={12} className="text-txt-3" />
                      <dt className="sr-only">{t("connectedApps.lastUsedLabel")}</dt>
                      <dd>{t("connectedApps.lastUsed", { date: formatDate(conn.lastUsedAt) })}</dd>
                    </div>
                </dl>
                <Button className="mt-3 w-full sm:w-auto sm:self-end" variant="secondary" size="sm" icon={<X size={13} />} onClick={() => setConfirmTarget(conn)}>
                  {t("connectedApps.revoke")}
                </Button>
              </li>
              );
            })}
          </ul>
        )}
      </section>

      {confirmTarget && (
        <ConfirmDialog
          title={t("connectedApps.revokeConfirmTitle")}
          description={t("connectedApps.revokeConfirmDesc", { clientId: confirmTarget.clientId })}
          confirmLabel={t("connectedApps.revoke")}
          danger
          icon={<X size={16} />}
          loading={revoking}
          onConfirm={handleRevoke}
          onCancel={() => setConfirmTarget(null)}
        />
      )}
    </div>
  );
}
