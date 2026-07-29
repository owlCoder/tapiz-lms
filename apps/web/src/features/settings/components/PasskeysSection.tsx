import { useState } from "react";
import type { PasskeyDto } from "@tapizlabs/sdk/auth";
import {
  Button,
  ConfirmDialog,
  FormError,
  Key,
  Laptop,
  Plus,
  RefreshCw,
  Skeleton,
  Smartphone,
  Trash,
  WarningTriangle,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { usePasskeys } from "../hooks/usePasskeys";
import { PasskeySetupWizard } from "./PasskeySetupWizard";

function PasskeyIcon({ deviceType }: { deviceType: string | null }) {
  return deviceType === "cross-platform" ? <Smartphone size={16} /> : <Laptop size={16} />;
}

export function PasskeysSection() {
  const { t, i18n } = useNamespace("dashboard");
  const { passkeys, loading, error: loadError, busy, supported, register, remove, refresh } = usePasskeys();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PasskeyDto | null>(null);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const handleRegister = async (label: string) => {
    const trimmed = label.trim();
    if (!trimmed) {
      setError(t("passkeys.errLabelRequired"));
      return;
    }
    setError(null);
    const errorKey = await register(trimmed);
    if (errorKey) {
      setError(t(`passkeys.${errorKey}`));
      return;
    }
    setAdding(false);
  };

  const handleRemove = async () => {
    if (!pendingDelete) return;
    const errorKey = await remove(pendingDelete.id);
    setPendingDelete(null);
    if (errorKey) setError(t(`passkeys.${errorKey}`));
  };

  if (!supported) {
    return (
      <div className="rounded-xl border border-warn/30 bg-warn/5 px-4 py-4" role="status">
        <div className="flex gap-3">
          <WarningTriangle size={18} className="mt-0.5 shrink-0 text-warn" />
          <p className="text-sm leading-relaxed text-txt-2">{t("passkeys.errSecurity")}</p>
        </div>
      </div>
    );
  }

  if (adding) {
    return (
      <PasskeySetupWizard
        busy={busy}
        error={error}
        onRegister={handleRegister}
        onErrorClear={() => setError(null)}
        onCancel={() => {
          setAdding(false);
          setError(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-7">
      <ol className="grid gap-3 sm:grid-cols-3" aria-label={t("passkeys.explainer")}>
        {[
          [<Key size={16} />, t("passkeys.wizard.stepName"), t("passkeys.wizard.nameHelp")],
          [<Laptop size={16} />, t("passkeys.wizard.stepPlace"), t("passkeys.wizard.placeHelp")],
          [<Smartphone size={16} />, t("passkeys.wizard.stepConfirm"), t("passkeys.wizard.confirmThisDevice")],
        ].map(([icon, title, description], index) => (
          <li key={index} className="rounded-xl border border-primary-300/12 bg-primary-300/6 px-4 py-3">
            <span className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-txt-1">
              <span className="text-primary-300">{icon}</span>
              {index + 1}. {title}
            </span>
            <p className="text-xs-plus leading-relaxed text-txt-2">{description}</p>
          </li>
        ))}
      </ol>

      {loadError ? (
        <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
          <WarningTriangle size={17} className="shrink-0 text-warn" />
          <span className="min-w-0 flex-1 text-sm text-txt-2">{t("passkeys.errLoad")}</span>
          <Button variant="secondary" size="sm" icon={<RefreshCw size={14} />} onClick={() => void refresh()}>
            {t("passkeys.retry")}
          </Button>
        </div>
      ) : null}

      {!loadError && loading ? (
        <div className="space-y-2" aria-busy="true">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : null}

      {!loadError && !loading && passkeys.length === 0 ? (
        <div className="flex min-h-36 flex-col items-center justify-center rounded-xl border border-dashed border-border-hi bg-ink-000/35 px-6 py-8 text-center">
          <Key size={22} className="mb-3 text-primary-300" />
          <p className="max-w-md text-sm leading-relaxed text-txt-2">{t("passkeys.descEmpty")}</p>
        </div>
      ) : null}

      {!loadError && passkeys.length > 0 ? (
        <ul className="divide-y divide-border/60 overflow-hidden rounded-xl border border-border-hi bg-ink-000/35">
          {passkeys.map((passkey) => (
            <li key={passkey.id} className="flex items-center gap-3 px-4 py-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-300/9 text-primary-300">
                <PasskeyIcon deviceType={passkey.deviceType} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-txt-1">{passkey.label}</span>
                <span className="mt-1 block text-xs-plus text-txt-2">
                  {passkey.lastUsedAt
                    ? t("passkeys.lastUsed", { date: formatDate(passkey.lastUsedAt) })
                    : t("passkeys.neverUsed", { date: formatDate(passkey.createdAt) })}
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                icon={<Trash size={14} />}
                aria-label={t("passkeys.remove")}
                onClick={() => setPendingDelete(passkey)}
              />
            </li>
          ))}
        </ul>
      ) : null}

      {!loadError ? (
        <Button type="button" icon={<Plus size={15} />} disabled={loading} onClick={() => setAdding(true)}>
          {t("passkeys.add")}
        </Button>
      ) : null}

      {error ? <FormError message={error} /> : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={t("passkeys.confirmRemoveTitle")}
        message={t("passkeys.confirmRemoveBody", { label: pendingDelete?.label ?? "" })}
        confirmLabel={t("passkeys.remove")}
        danger
        onConfirm={handleRemove}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
