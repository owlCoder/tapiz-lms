import { useTranslation } from "react-i18next";
import { Ban, Button, Key, StatusBadge } from "@tapizlabs/ui";
import type { ApiKey } from "@tapizlabs/sdk/api-keys";
import { formatDate } from "../../../utils/date";

interface ApiKeyRowProps {
  apiKey: ApiKey;
  onRevoke: (apiKey: ApiKey) => void;
}

/** One key: its name, what it may read, and how much it has been used. */
export function ApiKeyRow({ apiKey, onRevoke }: ApiKeyRowProps) {
  const { t } = useTranslation("admin");
  const revoked = Boolean(apiKey.revokedAt);

  return (
    <li className="flex flex-wrap items-center gap-3 border-t border-(--tapiz-card-border) px-4 py-3">
      <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--tapiz-bg-surface-muted) text-txt-2">
        <Key size={16} />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-semibold text-txt-1">{apiKey.name}</p>
          {revoked ? <StatusBadge variant="danger" label={t("apiKeys.status.revoked")} /> : null}
        </div>
        <p className="truncate font-mono text-xs text-txt-3">{apiKey.keyPrefix}... · {apiKey.scopes.join(", ")}</p>
        <p className="text-xs text-txt-3">
          {t("apiKeys.columns.requests")}: {apiKey.requestCount.toLocaleString()}
          {apiKey.lastUsedAt ? ` · ${t("apiKeys.columns.lastUsed")}: ${formatDate(apiKey.lastUsedAt)}` : ""}
        </p>
      </div>
      {revoked ? null : (
        <Button variant="secondary" size="sm" icon={<Ban size={14} />} onClick={() => onRevoke(apiKey)}>
          {t("apiKeys.actions.revoke")}
        </Button>
      )}
    </li>
  );
}
