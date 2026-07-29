// Row for passkey settings: register a new passkey and revoke existing ones.
import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { SRow } from "./shared/SRow";
import { Button, FormError, ConfirmDialog, Key, Laptop, Smartphone, Trash, Plus } from "@tapizlabs/ui";
import { usePasskeys } from "../hooks/usePasskeys";
import type { PasskeyDto } from "@tapizlabs/sdk/auth";

type View = "row" | "manage";

function PasskeyIcon({ deviceType }: { deviceType: string | null }) {
  // A roaming key is a physical object you carry; a platform credential lives on this device.
  return deviceType === "cross-platform" ? <Smartphone size={14} /> : <Laptop size={14} />;
}

export function PasskeyRow() {
  const { t, i18n } = useNamespace("dashboard");
  const { passkeys, loading, busy, supported, register, remove } = usePasskeys();
  const [view, setView] = useState<View>("row");
  const [label, setLabel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<PasskeyDto | null>(null);

  // Nothing to offer on a browser without WebAuthn, and a disabled row with an explanation the
  // user cannot act on is worse than no row at all.
  if (!supported) return null;

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language, { day: "numeric", month: "short", year: "numeric" });

  const handleRegister = async () => {
    const trimmed = label.trim();
    if (!trimmed) { setError(t("passkeys.errLabelRequired")); return; }
    setError(null);
    const errKey = await register(trimmed);
    if (errKey) { setError(t(`passkeys.${errKey}`)); return; }
    setLabel("");
  };

  const handleRemove = async () => {
    if (!pendingDelete) return;
    const errKey = await remove(pendingDelete.id);
    setPendingDelete(null);
    if (errKey) setError(t(`passkeys.${errKey}`));
  };

  if (view === "row") {
    return (
      <SRow
        icon={<Key size={16} />}
        label={t("passkeys.title")}
        desc={
          loading
            ? t("passkeys.loading")
            : passkeys.length === 0
              ? t("passkeys.descEmpty")
              : t("passkeys.descCount", { count: passkeys.length })
        }
        onClick={() => setView("manage")}
      />
    );
  }

  return (
    <div className="rounded-xl border border-border/55 bg-ink-100/48 p-4">
      <div className="mb-3 flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-300/10 text-primary-300 ring-1 ring-inset ring-primary-300/20">
          <Key size={16} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-display text-sm font-semibold text-txt-1">{t("passkeys.title")}</div>
          <div className="mt-0.5 text-xs-plus leading-snug text-txt-3">{t("passkeys.explainer")}</div>
        </div>
        <Button variant="secondary" onClick={() => { setView("row"); setError(null); }}>
          {t("passkeys.done")}
        </Button>
      </div>

      {passkeys.length > 0 && (
        <ul className="mb-3 flex flex-col gap-2">
          {passkeys.map((passkey) => (
            <li
              key={passkey.id}
              className="flex items-center gap-3 rounded-lg border border-border/45 bg-ink-200/40 px-3 py-2"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-ink-300/70 text-txt-4">
                <PasskeyIcon deviceType={passkey.deviceType} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-txt-1">{passkey.label}</span>
                <span className="block text-xs text-txt-4">
                  {passkey.lastUsedAt
                    ? t("passkeys.lastUsed", { date: formatDate(passkey.lastUsedAt) })
                    : t("passkeys.neverUsed", { date: formatDate(passkey.createdAt) })}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setPendingDelete(passkey)}
                aria-label={t("passkeys.remove")}
                className="shrink-0 rounded-lg p-2 text-txt-4 transition-colors hover:bg-warn/10 hover:text-warn"
              >
                <Trash size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") void handleRegister(); }}
          maxLength={100}
          placeholder={t("passkeys.labelPlaceholder")}
          className="flex-1 rounded-lg border border-border/55 bg-ink-200/40 px-3 py-2 text-sm text-txt-1 outline-none transition-colors focus:border-primary-300/45"
        />
        <Button onClick={handleRegister} disabled={busy}>
          <Plus size={14} />
          {busy ? t("passkeys.adding") : t("passkeys.add")}
        </Button>
      </div>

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
