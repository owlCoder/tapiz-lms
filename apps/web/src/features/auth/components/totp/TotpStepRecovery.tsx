// Step 3: Show and copy one-time recovery codes.
import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Check, Copy } from "@tapizlabs/ui";
import { InfoBanner } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";

interface Props {
  recoveryCodes: string[];
  onDone: () => void;
}

export function TotpStepRecovery({ recoveryCodes, onDone }: Props) {
  const { t } = useNamespace("auth");
  const [copied, setCopied] = useState(false);

  const copyRecoveryCodes = () => {
    navigator.clipboard.writeText(recoveryCodes.join("\n"))
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="text-center">
        <h4 className="mb-1 text-lg font-bold text-txt-1">{t("login.totpSetup.recoveryTitle")}</h4>
        <p className="text-sm leading-relaxed text-txt-2">{t("login.totpSetup.recoveryDescPre")}<strong>{t("login.totpSetup.recoveryDescOnce")}</strong>{t("login.totpSetup.recoveryDescPost")}</p>
      </div>
      <div className="mt-5 rounded-2xl border border-border/70 bg-ink-100/55 p-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {recoveryCodes.map((code) => (
            <code key={code} className="rounded-lg border border-border/70 bg-ink-000/55 px-3 py-2 text-center text-sm font-semibold text-txt-1">{code}</code>
          ))}
        </div>
      </div>
      <button type="button" onClick={copyRecoveryCodes}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-sm text-txt-2 outline-none transition-colors hover:bg-(--tapiz-bg-surface-muted) focus-visible:ring-2 focus-visible:ring-primary-300 motion-reduce:transition-none">
        {copied ? <Check size={14} className="text-good" /> : <Copy size={14} />}
        {copied ? t("login.totpSetup.copied") : t("login.totpSetup.copyRecoveryCodes")}
      </button>
      <InfoBanner className="mt-4" variant="warn" text={t("login.totpSetup.recoveryWarn")} />
      <div className="mt-5 flex justify-end border-t border-border/70 pt-4">
        <Button variant="primary" className="w-full sm:w-auto sm:min-w-44" onClick={onDone} icon={<Check size={14} />}>{t("login.totpSetup.activated")}</Button>
      </div>
    </div>
  );
}
