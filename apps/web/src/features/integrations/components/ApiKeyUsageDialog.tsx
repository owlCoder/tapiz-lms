import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, FileText, InfoBanner } from "@tapizlabs/ui";
import { env } from "../../../lib/env";
import { ALL_SCOPES, SCOPE_ENDPOINTS } from "../scopes";

/** What an outside system has to send, and which address each permission opens. */
export function ApiKeyUsageDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("apiKeys.usageSection")}
      icon={<FileText size={18} />}
      size="lg"
      footer={<Button icon={<Check size={14} />} onClick={onClose}>{tc("common.close")}</Button>}
    >
      <div className="space-y-4">
        <InfoBanner text={t("apiKeys.info")} />
        <p className="text-sm text-txt-2">{t("apiKeys.usage.intro")}</p>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-txt-3">{t("apiKeys.usage.authHeader")}</p>
          <pre className="overflow-x-auto rounded-xl bg-(--tapiz-bg-surface-muted) px-3 py-2 font-mono text-xs text-txt-1">Authorization: Bearer &lt;api_key&gt;</pre>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-txt-3">{t("apiKeys.usage.endpoints")}</p>
          <ul className="divide-y divide-(--tapiz-card-border) rounded-xl border border-(--tapiz-card-border)">
            {ALL_SCOPES.map((scope) => {
              const endpoint = SCOPE_ENDPOINTS[scope];
              return endpoint ? (
                <li key={scope} className="flex flex-col gap-1 px-3 py-2 sm:flex-row sm:gap-4">
                  <span className="font-mono text-xs font-semibold text-txt-1 sm:w-32 sm:shrink-0">{scope}</span>
                  <span className="min-w-0 break-all font-mono text-xs text-txt-3">{endpoint.method} {env.restApiUrl}{endpoint.path}{endpoint.params}</span>
                </li>
              ) : null;
            })}
          </ul>
        </div>
        <p className="text-xs text-txt-3">{t("apiKeys.usage.note")}</p>
      </div>
    </BaseModal>
  );
}
