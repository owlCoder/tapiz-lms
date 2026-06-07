import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, CheckCircle, Clock, Copy, Eye, EyeOff, Info } from "@tapizlabs/ui";
import { adminInputClass as inputClass } from "../../admin";
import { licenseService, useCurrentLicense } from "..";
import { LicenseIcon } from "./LicenseIcon";

function formatDate(value?: string | null) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleDateString();
}

export function LicenseKeyPanel() {
  const { t } = useTranslation("admin");
  const { t: tc } = useTranslation("common");
  const [key, setKey] = useState("");
  const [showEnteredKey, setShowEnteredKey] = useState(false);
  const [showCurrentKey, setShowCurrentKey] = useState(false);
  const [showActivationId, setShowActivationId] = useState(false);
  const [copiedField, setCopiedField] = useState<"licenseKey" | "activationId" | null>(null);
  const qc = useQueryClient();
  const current = useCurrentLicense();
  const activate = useMutation({
    mutationFn: () => licenseService.activateForFaculty(key),
    onSuccess: () => {
      setKey("");
      qc.invalidateQueries({ queryKey: ["license", "current"] });
    },
  });
  const snapshot = current.data;
  const status = snapshot?.status ?? "none";
  const isActive = status === "active";
  const statusTone = isActive ? "text-good border-good/40 bg-good/10" : "text-txt-3 border-border bg-transparent";
  const statusLabel = status === "active"
    ? t("shared.status.licenseActive")
    : t(`licenses.statuses.${status}`, { defaultValue: status });
  const currentLicenseKey = snapshot?.licenseKey ?? null;
  const activationId = deriveActivationDisplay(currentLicenseKey);

  const maskValue = (value: string) => "*".repeat(Math.max(12, value.length));
  const copyValue = async (field: "licenseKey" | "activationId", value: string) => {
    await navigator.clipboard?.writeText(value);
    setCopiedField(field);
    window.setTimeout(() => setCopiedField((current) => current === field ? null : current), 1500);
  };

  return (
    <div className="min-w-0 border border-border border-t-2 border-t-primary-300 bg-ink-200 animate-fade-in-up">
      <div className="flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-start gap-3">
          <div className="mt-0.5 shrink-0 border border-primary-300/30 bg-primary-300/10 p-2">
            <LicenseIcon size={16} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-base font-semibold text-txt-1 sm:text-lg">{t("fm.license.panelTitle")}</div>
            <div className="mt-1 font-mono text-[11px] leading-relaxed text-txt-3">{t("fm.license.panelSubtitle")}</div>
          </div>
        </div>
        {snapshot?.isTrial && <span className="font-mono text-[9px] uppercase tracking-[.14em] text-signal-400 border border-signal-400/40 px-2 py-1">{t("licenses.labels.trial")}</span>}
      </div>
      <div className="grid min-w-0 gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
        <div className="border border-border bg-ink-300 px-4 py-3">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[.16em] text-txt-4 mb-2">{t("fm.license.fields.plan")}</div>
            <div className="font-display text-xl font-semibold text-txt-1 uppercase">{t(`shared.plans.${snapshot?.plan ?? "starter"}`)}</div>
          </div>
        </div>

        <div className="border border-border bg-ink-300 px-4 py-3">
          <div>
            <div className="font-mono text-[9px] uppercase tracking-[.16em] text-txt-4 mb-2">{t("fm.license.fields.status")}</div>
            <div className={`inline-flex items-center gap-2 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.12em] border ${statusTone}`}>
              {isActive ? <CheckCircle size={12} /> : <Info size={12} />}
              {statusLabel}
            </div>
          </div>
        </div>

        {currentLicenseKey ? (
          <SecretRow
            label={t("fm.license.fields.currentKey")}
            value={currentLicenseKey}
            shown={showCurrentKey}
            copied={copiedField === "licenseKey"}
            onToggle={() => setShowCurrentKey((current) => !current)}
            onCopy={() => copyValue("licenseKey", currentLicenseKey)}
            maskValue={maskValue}
            copyLabel={tc("common.copy")}
            copiedLabel={tc("common.copied")}
          />
        ) : (
          <div className="border border-border bg-ink-300 px-4 py-3" />
        )}

        {activationId ? (
          <SecretRow
            label={t("fm.license.fields.activationId")}
            value={activationId}
            shown={showActivationId}
            copied={copiedField === "activationId"}
            onToggle={() => setShowActivationId((current) => !current)}
            onCopy={() => copyValue("activationId", activationId)}
            maskValue={maskValue}
            copyLabel={tc("common.copy")}
            copiedLabel={tc("common.copied")}
            footer={(
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[10px] text-txt-4">
                {t("fm.license.idActivationText")}
              </div>
            )}
          />
        ) : (
          <div className="border border-border bg-ink-300 px-4 py-3" />
        )}

        <div className="border border-border bg-ink-300 px-4 py-3 space-y-2">
          <div className="font-mono text-[9px] uppercase tracking-[.16em] text-txt-4">{t("fm.license.fields.expires")}</div>
          <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-[.08em] text-txt-2">
            <Clock size={13} className="text-signal-400 shrink-0" />
            <span>{formatDate(snapshot?.licenseExpiresAt)}</span>
          </div>
          <div className="pt-1 font-mono text-[9px] uppercase tracking-[.16em] text-txt-4">{t("fm.license.fields.graceUntil")}</div>
          <div className="flex items-center gap-2 font-mono text-[10.5px] tracking-[.08em] text-primary-300">
            <Clock size={13} className="shrink-0" />
            <span>{snapshot?.graceUntil ? formatDate(snapshot.graceUntil) : "—"}</span>
          </div>
        </div>

        <form
          className="min-w-0 space-y-2 border border-border bg-ink-300 px-4 py-4 md:col-span-2 xl:col-span-1"
          onSubmit={(e) => { e.preventDefault(); activate.mutate(); }}
        >
          <div className="font-mono text-[9px] uppercase tracking-[.16em] text-txt-4">{t("fm.license.fields.key")}</div>
          <div className="flex flex-col gap-3">
            <div className="relative min-w-0 flex-1">
              <input
                type={showEnteredKey ? "text" : "password"}
                value={key}
                onChange={(e) => setKey(e.target.value.toUpperCase())}
                placeholder="TPZ-XXXX-XXXX-XXXX-XXXX-XXXX"
                className={`${inputClass} pr-10 font-mono`}
              />
              <button
                type="button"
                onClick={() => setShowEnteredKey((current) => !current)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-4 transition-colors hover:text-txt-2"
                aria-label={showEnteredKey ? "Hide key" : "Show key"}
              >
                {showEnteredKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            {activate.isError && <div className="font-mono text-[11px] text-danger">{t("fm.license.activateError")}</div>}
            {activate.isSuccess && <div className="font-mono text-[11px] text-good">{t("fm.license.activateSuccess")}</div>}
            <Button variant="primary" type="submit" icon={<LicenseIcon size={14} />} disabled={!key.trim()} loading={activate.isPending}>
              {t("fm.license.activate")}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface SecretRowProps {
  label: string;
  value: string;
  shown: boolean;
  copied: boolean;
  onToggle: () => void;
  onCopy: () => void;
  maskValue: (value: string) => string;
  copyLabel: string;
  copiedLabel: string;
  footer?: React.ReactNode;
}

function SecretRow({ label, value, shown, copied, onToggle, onCopy, maskValue, copyLabel, copiedLabel, footer }: SecretRowProps) {
  return (
    <div className="min-w-0 space-y-1.5 border border-border bg-ink-300 px-4 py-3">
      <div className="font-mono text-[9px] uppercase tracking-[.16em] text-txt-4">{label}</div>
      <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 border border-border bg-ink-200 px-3 py-2 font-mono text-[11px] text-txt-2 overflow-hidden text-ellipsis whitespace-nowrap">
          {shown ? value : maskValue(value)}
        </div>
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex h-9 w-full items-center justify-center border border-border bg-ink-200 text-txt-3 transition-colors hover:text-txt-1 hover:border-primary-300 sm:w-9 sm:shrink-0"
          aria-label={shown ? "Hide value" : "Show value"}
        >
          {shown ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
        <button
          type="button"
          onClick={onCopy}
          className="inline-flex h-9 w-full items-center justify-center gap-1.5 border border-border bg-ink-200 px-3 font-mono text-[10px] uppercase tracking-[.08em] text-txt-3 transition-colors hover:text-txt-1 hover:border-primary-300 sm:w-auto sm:shrink-0"
        >
          <Copy size={13} />
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      {footer ? <div className="pt-2 border-t border-border/70">{footer}</div> : null}
    </div>
  );
}


function deriveActivationDisplay(licenseKey?: string | null): string | null {
  if (!licenseKey) return null;
  const parts = licenseKey.split("-").filter(Boolean);
  if (parts.length < 4) return null;
  return `TAPIZ-LMS-ID-${parts.slice(1, 4).join("")}`;
}
