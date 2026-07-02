// Step 1: Display QR code and manual secret for the user to scan.
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode-generator";
import { Check, Shield, X, ArrowRight } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";

interface Props {
  otpauthUrl: string;
  secret: string;
  onNext: () => void;
  onCancel: () => void;
}

export function TotpStepScan({ otpauthUrl, secret, onNext, onCancel }: Props) {
  const { t } = useTranslation("common");
  const { t: tAuth } = useNamespace("auth");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!otpauthUrl) return;
    let cancelled = false;
    try {
      const qr = QRCode(0, "M");
      qr.addData(otpauthUrl);
      qr.make();
      const cellSize = 4, margin = cellSize * 2;
      const size = qr.getModuleCount() * cellSize + margin * 2;
      const canvas = document.createElement("canvas");
      canvas.width = size; canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas not supported");
      ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, size, size);
      ctx.fillStyle = "#000000";
      for (let row = 0; row < qr.getModuleCount(); row++)
        for (let col = 0; col < qr.getModuleCount(); col++)
          if (qr.isDark(row, col)) ctx.fillRect(margin + col * cellSize, margin + row * cellSize, cellSize, cellSize);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (!cancelled) { setQrDataUrl(canvas.toDataURL()); setQrError(false); }
    } catch { if (!cancelled) setQrError(true); }
    return () => { cancelled = true; };
  }, [otpauthUrl]);

  const copySecret = () => {
    navigator.clipboard.writeText(secret).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  };

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Shield size={18} className="text-primary-600" />
          <h2 className="text-lg font-bold text-txt-1">{tAuth("login.totpSetup.scanTitle")}</h2>
        </div>
        <p className="text-sm text-txt-2">{tAuth("login.totpSetup.scanInstructionsPre")} <strong>Google Authenticator</strong>, <strong>Authy</strong> {tAuth("login.totpSetup.scanInstructionsPost")}</p>
      </div>
      <div className="flex justify-center">
        <div className="p-4 bg-white rounded-2xl shadow-md border border-gray-100">
          {qrDataUrl && !qrError
            ? <img src={qrDataUrl} alt={tAuth("login.totpSetup.scanAlt")} className="w-48 h-48 rounded-lg" />
            : <div className="w-48 h-48 bg-ink-100 rounded-xl animate-pulse" />}
        </div>
      </div>
      <div className="text-sm">
        <p className="text-txt-2 pl-1 select-none">{tAuth("login.totpSetup.manualEntryHint")}</p>
        <div className="mt-3 p-3 bg-ink-100 rounded-xl flex items-center gap-2">
          <code className="flex-1 font-mono text-xs text-txt-1 break-all">{secret}</code>
          <button onClick={copySecret} className="shrink-0 p-1.5 rounded-lg hover:bg-ink-200 transition-colors" title={t("common.copy")}>
            {copied ? <Check size={14} className="text-green-600" /> : (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
            )}
          </button>
        </div>
        <p className="text-xs text-emerald-600 pl-1 mt-2">{tAuth("login.totpSetup.manualEntryTip")}</p>
      </div>
      <div className="flex gap-2 pt-1">
        <Button variant="primary" className="w-1/2 sm:w-auto" icon={<ArrowRight size={16} />} onClick={onNext}>{tAuth("login.totpSetup.nextStep")}</Button>
        <Button variant="secondary" className="w-1/2 sm:w-auto" icon={<X size={16} />} onClick={onCancel}>{t("common.cancel")}</Button>
      </div>
    </div>
  );
}

