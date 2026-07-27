import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, CheckCircle, Clock, Eye, EyeOff, Info, InfoBanner, Surface } from "@tapizlabs/ui";
import { adminInputClass as inputClass } from "../../admin";
import { licenseService, useCurrentLicense } from "..";
import { formatDateLong } from "../../../utils/date";
import { LicenseIcon } from "./LicenseIcon";
import { SecretRow } from "./SecretRow";

function formatDate(value?: string | null) {
  if (!value) return "-";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : formatDateLong(value);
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
  const statusTone = isActive ? "text-good border-good/40 bg-good/10" : "text-txt-3 border-border/60 bg-transparent";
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
    <div className="space-y-3">
      {snapshot?.earlyRenewalEligible && (
        <InfoBanner
          text={t("fm.license.earlyRenewalBanner", {
            percent: snapshot.earlyRenewalDiscountPercent,
            date: formatDate(snapshot.licenseExpiresAt),
          })}
        />
      )}

      <Surface radius="xl" padding="none" className="min-w-0 border-border/60 animate-fade-in-up">
        <div className="flex flex-col gap-3 border-b border-border/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex min-w-0 items-start gap-3">
            <div className="mt-0.5 shrink-0 rounded-xl border border-primary-300/30 bg-primary-300/10 p-2">
              <LicenseIcon size={16} />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-semibold text-txt-1 sm:text-lg">{t("fm.license.panelTitle")}</div>
              <div className="mt-1 text-xs leading-relaxed text-txt-3">{t("fm.license.panelSubtitle")}</div>
            </div>
          </div>
          {snapshot?.isTrial && <span className="rounded-full text-2xs font-semibold text-signal-400 border border-signal-400/40 px-2 py-0.5">{t("licenses.labels.trial")}</span>}
        </div>
        <div className="grid min-w-0 gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
          <div className="relative overflow-hidden rounded-xl border border-border/60 bg-ink-200 px-4 py-3">
            {/* Mini decorative doodle bleeding off the bottom-right corner - low-alpha, clipped to the card, behind the content (Android dashboard-card parity). */}
            <LicenseIcon size={84} className="pointer-events-none absolute -bottom-4 -right-4 -rotate-12 text-primary-300 opacity-10" />
            <div className="relative">
              <div className=" text-2xs font-semibold text-txt-4 mb-2">{t("fm.license.fields.plan")}</div>
              <div className="font-display text-xl font-semibold text-txt-1">{t(`shared.plans.${snapshot?.plan ?? "starter"}`)}</div>
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-ink-200 px-4 py-3">
            <div>
              <div className=" text-2xs font-semibold text-txt-4 mb-2">{t("fm.license.fields.status")}</div>
              <div className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-2xs font-semibold border ${statusTone}`}>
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
            <div className="rounded-xl border border-border/60 bg-ink-200 px-4 py-3" />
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
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-txt-4">
                  {t("fm.license.idActivationText")}
                </div>
              )}
            />
          ) : (
            <div className="rounded-xl border border-border/60 bg-ink-200 px-4 py-3" />
          )}

          <div className="rounded-xl border border-border/60 bg-ink-200 px-4 py-3 space-y-2">
            <div className=" text-2xs font-semibold text-txt-4">{t("fm.license.fields.expires")}</div>
            <div className="flex items-center gap-2 text-2xs font-semibold text-txt-2">
              <Clock size={13} className="text-signal-400 shrink-0" />
              <span>{formatDate(snapshot?.licenseExpiresAt)}</span>
            </div>
            <div className="pt-1 text-2xs font-semibold text-txt-4">{t("fm.license.fields.graceUntil")}</div>
            <div className="flex items-center gap-2 text-2xs font-semibold text-primary-300">
              <Clock size={13} className="shrink-0" />
              <span>{snapshot?.graceUntil ? formatDate(snapshot.graceUntil) : "-"}</span>
            </div>
          </div>

          <form
            className="rounded-xl min-w-0 space-y-2 border border-border/60 bg-ink-200 px-4 py-4 md:col-span-2 xl:col-span-1"
            onSubmit={(e) => { e.preventDefault(); activate.mutate(); }}
          >
            <div className=" text-2xs font-semibold text-txt-4">{t("fm.license.fields.key")}</div>
            <div className="flex flex-col gap-3">
              <div className="relative min-w-0 flex-1">
                <input
                  type={showEnteredKey ? "text" : "password"}
                  value={key}
                  onChange={(e) => setKey(e.target.value.toUpperCase())}
                  placeholder="TPZ-XXXX-XXXX-XXXX-XXXX-XXXX"
                  className={`${inputClass} pr-10`}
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
              {activate.isError && <div className="text-xs text-danger">{t("fm.license.activateError")}</div>}
              {activate.isSuccess && <div className="text-xs text-good">{t("fm.license.activateSuccess")}</div>}
              <Button variant="primary" type="submit" icon={<LicenseIcon size={14} />} disabled={!key.trim()} loading={activate.isPending}>
                {t("fm.license.activate")}
              </Button>
            </div>
          </form>
        </div>
      </Surface>
    </div>
  );
}


function deriveActivationDisplay(licenseKey?: string | null): string | null {
  if (!licenseKey) return null;
  const parts = licenseKey.split("-").filter(Boolean);
  if (parts.length < 4) return null;
  return `TAPIZ-LMS-ID-${parts.slice(1, 4).join("")}`;
}
