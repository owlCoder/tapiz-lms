// Step 3: Show and copy one-time recovery codes.
import { useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Check } from "../../../../shared/components/icons";
import { Button } from "../../../../shared/components/ui/forms/Button";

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
        <h2 className="text-lg font-bold text-gray-900 mb-1">{t("login.totpSetup.recoveryTitle")}</h2>
        <p className="text-sm text-gray-500">{t("login.totpSetup.recoveryDescPre")}<strong>{t("login.totpSetup.recoveryDescOnce")}</strong>{t("login.totpSetup.recoveryDescPost")}</p>
      </div>
      <div className="bg-gray-50 border border-gray-200 rounded-2xl p-4">
        <div className="grid grid-cols-2 gap-2">
          {recoveryCodes.map((code) => (
            <code key={code} className="font-mono text-sm text-gray-800 bg-white px-3 py-2 rounded-lg border border-gray-200 text-center tracking-widest">{code}</code>
          ))}
        </div>
      </div>
      <button onClick={copyRecoveryCodes}
        className="flex items-center justify-center gap-2 w-full text-sm text-primary-600 hover:text-primary-800 py-2 rounded-xl hover:bg-primary-50 transition-colors">
        {copied ? <Check size={14} className="text-emerald-600" /> : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        )}
        {copied ? t("login.totpSetup.copied") : t("login.totpSetup.copyRecoveryCodes")}
      </button>
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
        Ovi kodovi se ne mogu ponovo prikazati. Ako ih izgubite i izgubite pristup aplikaciji, nećete moći da se prijavite.
      </div>
      <Button variant="primary" fullWidth onClick={onDone} icon={<Check size={14} />}>{t("login.totpSetup.activated")}</Button>
    </div>
  );
}
