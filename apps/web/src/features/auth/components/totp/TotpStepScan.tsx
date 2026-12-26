// Step 1: Display QR code and manual secret for the user to scan.
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import QRCode from "qrcode-generator";
import { Check, Copy, Shield, X, ArrowRight } from "@tapizlabs/ui";
import { Button } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";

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
      // QR data is generated imperatively in the effect, so the rendered data URL must be committed after canvas generation.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- publish asynchronously generated QR output
      if (!cancelled) { setQrDataUrl(canvas.toDataURL()); setQrError(false); }
    } catch { if (!cancelled) setQrError(true); }
    return () => { cancelled = true; };
  }, [otpauthUrl]);

  const copySecret = () => {
    navigator.clipboard.writeText(secret).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  };

  return (
    <div className="@container">
      {/* Side by side only when the wizard itself is wide: the sign-in card is narrow on any screen. */}
      <div className="grid gap-6 @2xl:grid-cols-[minmax(0,1fr)_17rem] @2xl:items-start">
        <div className="min-w-0">
          <div className="mb-5 flex items-start gap-3">
            <span className="tapiz-icon-tile grid size-10 shrink-0 place-items-center rounded-xl"><Shield size={18} /></span>
            <div>
              <h4 className="text-lg font-bold text-txt-1">{tAuth("login.totpSetup.scanTitle")}</h4>
              <p className="mt-1 text-sm leading-relaxed text-txt-2">{tAuth("login.totpSetup.scanInstructionsPre")} <strong>Google Authenticator</strong>, <strong>Authy</strong> {tAuth("login.totpSetup.scanInstructionsPost")}</p>
            </div>
          </div>

          <div className="rounded-xl border border-border/70 bg-ink-100/55 p-4">
            <p className="text-xs-plus leading-relaxed text-txt-2">{tAuth("login.totpSetup.manualEntryHint")}</p>
            <div className="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-border/70 bg-ink-000/55 px-3">
              <code className="min-w-0 flex-1 break-all font-mono text-xs text-txt-1">{secret}</code>
              <button type="button" onClick={copySecret} className="grid size-8 shrink-0 place-items-center rounded-lg text-txt-3 outline-none transition-colors hover:bg-ink-200 hover:text-primary-300 focus-visible:ring-2 focus-visible:ring-primary-300 motion-reduce:transition-none" title={t("common.copy")}>
                {copied ? <Check size={14} className="text-good" /> : <Copy size={14} />}
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-good">{tAuth("login.totpSetup.manualEntryTip")}</p>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[17rem] rounded-2xl border border-border/70 bg-white p-4 shadow-sm">
          {qrDataUrl && !qrError
            ? <img src={qrDataUrl} alt={tAuth("login.totpSetup.scanAlt")} className="aspect-square w-full rounded-lg" />
            : <PageLoadingState size="compact" />}
        </div>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border/70 pt-4 sm:flex-row sm:justify-end">
        <Button variant="secondary" className="w-full sm:w-auto sm:min-w-32" icon={<X size={16} />} onClick={onCancel}>{t("common.cancel")}</Button>
        <Button variant="primary" className="w-full sm:w-auto sm:min-w-40" iconRight={<ArrowRight size={16} />} onClick={onNext}>{tAuth("login.totpSetup.nextStep")}</Button>
      </div>
    </div>
  );
}
