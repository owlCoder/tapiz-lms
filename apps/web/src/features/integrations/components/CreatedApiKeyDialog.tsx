import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, Copy, Eye, EyeOff, InfoBanner, Key } from "@tapizlabs/ui";
import type { ApiKey } from "@tapizlabs/sdk/api-keys";
import { env } from "../../../lib/env";
import { SCOPE_ENDPOINTS } from "../scopes";

interface CreatedApiKeyDialogProps {
  apiKey: ApiKey;
  plaintextKey: string;
  onClose: () => void;
}

/** The only time the whole key can be seen, with a request that already works. */
export function CreatedApiKeyDialog({ apiKey, plaintextKey, onClose }: CreatedApiKeyDialogProps) {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const endpoint = SCOPE_ENDPOINTS[apiKey.scopes[0]];

  const copy = () => {
    navigator.clipboard?.writeText(plaintextKey);
    setCopied(true);
  };

  return (
    <BaseModal
      isOpen
      onClose={onClose}
      title={t("apiKeys.createdSection")}
      subtitle={t("apiKeys.createdSectionSubtitle")}
      icon={<Key size={18} />}
      size="lg"
      closeOnBackdrop={false}
      footer={<Button icon={<Check size={14} />} onClick={onClose}>{tc("common.close")}</Button>}
    >
      <div className="space-y-4">
        <InfoBanner variant="warn" text={t("apiKeys.createdWarning")} />
        <div>
          <p className="mb-1.5 text-xs font-semibold text-txt-3">{t("apiKeys.form.key")}</p>
          <p className="break-all rounded-xl bg-(--tapiz-bg-surface-muted) px-3 py-2 font-mono text-xs text-txt-1">
            {shown ? plaintextKey : `${plaintextKey.slice(0, 10)}${"•".repeat(20)}`}
          </p>
          <div className="mt-2 flex gap-2">
            <Button variant="secondary" size="sm" icon={shown ? <EyeOff size={14} /> : <Eye size={14} />} onClick={() => setShown((value) => !value)}>
              {t(shown ? "apiKeys.hide" : "apiKeys.show")}
            </Button>
            <Button variant="secondary" size="sm" icon={<Copy size={14} />} onClick={copy}>
              {copied ? tc("common.copied") : tc("common.copy")}
            </Button>
          </div>
        </div>
        <div>
          <p className="mb-1.5 text-xs font-semibold text-txt-3">{t("apiKeys.usage.tryIt")}</p>
          <pre className="overflow-x-auto whitespace-pre-wrap wrap-break-word rounded-xl bg-(--tapiz-bg-surface-muted) px-3 py-2 font-mono text-xs text-txt-1">
{`curl "${env.restApiUrl}${endpoint?.path ?? "/integrations/v1/students"}${endpoint?.params ?? "?subjectId=<id>"}" \\
  -H "Authorization: Bearer ${plaintextKey}"`}
          </pre>
        </div>
      </div>
    </BaseModal>
  );
}
