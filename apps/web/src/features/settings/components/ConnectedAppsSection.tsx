import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { Button, ChevronLeft, ConfirmDialog, Link2, Skeleton, X } from "@tapizlabs/ui";
import { useToast } from "../../../shared/hooks/useToast";
import { useApiError } from "../../../shared/hooks/useApiError";
import { formatDate } from "../../../utils/date";
import { useOAuthConnections, useRevokeOAuthConnection } from "../hooks/useOAuthConnections";
import { SettingsCard } from "./shared/SettingsCard";
import { EcosystemLogoMark, type LogoMarkVariant } from "../../../shared/components/ui/EcosystemLogoMark";
import type { OAuthConnectionDto } from "@tapizlabs/sdk/contracts";

interface ConnectedAppsSectionProps {
  onBack: () => void;
}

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

export function ConnectedAppsSection({ onBack }: ConnectedAppsSectionProps) {
  const { t } = useNamespace("settings");
  const { showToast } = useToast();
  const { resolveApiError } = useApiError();

  const { data: connections, isLoading, isError } = useOAuthConnections();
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
    <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-txt-3 transition-colors hover:text-txt-1"
      >
        <ChevronLeft size={14} /> {t("connectedApps.back")}
      </button>

      <SettingsCard>
        <h3 className="mb-1 font-display text-sm font-bold text-txt-1">{t("connectedApps.title")}</h3>
        <p className="mb-3 text-[13px] leading-snug text-txt-3">{t("connectedApps.intro")}</p>

        {isLoading && (
          <div className="space-y-2">
            {[0, 1].map((i) => <Skeleton key={i} className="h-14 w-full" />)}
          </div>
        )}

        {!isLoading && isError && (
          <p className="text-[13px] text-warn">{t("connectedApps.loadError")}</p>
        )}

        {!isLoading && !isError && (connections?.length ?? 0) === 0 && (
          <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-ink-100/38 px-6 py-8 text-center">
            <span className="mb-3 grid size-11 place-items-center rounded-xl border border-primary-300/20 bg-primary-300/9 text-primary-300"><Link2 size={19} /></span>
            <p className="max-w-sm text-[13px] leading-relaxed text-txt-3">{t("connectedApps.empty")}</p>
          </div>
        )}

        {!isLoading && !isError && (connections?.length ?? 0) > 0 && (
          <div className="space-y-2">
            {connections!.map((conn) => {
              const logoVariant = CLIENT_ID_TO_LOGO_VARIANT[conn.clientId];
              return (
              <div
                key={conn.id}
                className="flex items-center gap-3 rounded-xl border border-border/55 bg-ink-100/48 p-3.5"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-300/10 text-primary-300 ring-1 ring-inset ring-primary-300/20">
                  {logoVariant ? <EcosystemLogoMark variant={logoVariant} tone="mono" size={18} /> : <Link2 size={16} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-display text-sm font-semibold text-txt-1">{conn.clientId}</div>
                  <div className="mt-0.5 text-[12px] text-txt-3">
                    {t("connectedApps.connectedSince", { date: formatDate(conn.createdAt) })}
                    {" · "}
                    {t("connectedApps.lastUsed", { date: formatDate(conn.lastUsedAt) })}
                  </div>
                </div>
                <Button variant="secondary" size="sm" icon={<X size={13} />} onClick={() => setConfirmTarget(conn)}>
                  {t("connectedApps.revoke")}
                </Button>
              </div>
              );
            })}
          </div>
        )}
      </SettingsCard>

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
