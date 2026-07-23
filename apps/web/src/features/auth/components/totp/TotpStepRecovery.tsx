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
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-txt-1 mb-1">{t("login.totpSetup.recoveryTitle")}</h2>
        <p className="text-sm text-txt-2">{t("login.totpSetup.recoveryDescPre")}<strong>{t("login.totpSetup.recoveryDescOnce")}</strong>{t("login.totpSetup.recoveryDescPost")}</p>
      </div>
      <div className="bg-ink-300 border border-border/60 rounded-2xl p-4">
        <div className="grid grid-cols-2 gap-2">
          {recoveryCodes.map((code) => (
            <code key={code} className="font-semibold text-sm text-txt-1 bg-ink-400 px-3 py-2 rounded-lg border border-border/60 text-center">{code}</code>
          ))}
        </div>
      </div>
      <button onClick={copyRecoveryCodes}
        className="flex items-center justify-center gap-2 w-full text-sm text-primary-300 hover:text-primary-400 py-2 rounded-xl hover:bg-primary-300/10 transition-colors">
        {copied ? <Check size={14} className="text-good" /> : <Copy size={14} />}
        {copied ? t("login.totpSetup.copied") : t("login.totpSetup.copyRecoveryCodes")}
      </button>
      <InfoBanner variant="warn" text={t("login.totpSetup.recoveryWarn")} />
      <Button variant="primary" fullWidth onClick={onDone} icon={<Check size={14} />}>{t("login.totpSetup.activated")}</Button>
    </div>
  );
}


