// Institution-plan-only: lets a faculty/university admin opt into Bring Your Own
// Storage (BYOS) - new file uploads go to their own S3-compatible bucket instead
// of Tapiz's shared storage. Silent PlanGate: irrelevant for starter/pro admins,
// so no upgrade prompt clutters their settings.
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../i18n/useNamespace";
import { storageSettingsService } from "@tapizlabs/sdk/storage-settings";
import { PlanGate } from "../../plan";
import { SRow } from "./shared/SRow";
import { SettingsCard } from "./shared/SettingsCard";
import { SInput } from "./shared/SInput";
import { Button, FormError, InfoBanner, Switch, Gear, ConfirmDialog } from "@tapizlabs/ui";

const STORAGE_SETTINGS_QUERY_KEY = ["storageSettings", "current"];

function StorageSettingsCardContent() {
  const { t } = useNamespace("settings");
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [form, setForm] = useState({ endpoint: "", region: "", bucket: "", accessKeyId: "", secretAccessKey: "" });
  const [migrateExisting, setMigrateExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: status, isLoading } = useQuery({
    queryKey: STORAGE_SETTINGS_QUERY_KEY,
    queryFn: () => storageSettingsService.current(),
    staleTime: 60_000,
  });

  const enableMutation = useMutation({
    mutationFn: () => storageSettingsService.enableByos({ ...form, migrateExisting }),
    onSuccess: (result) => {
      queryClient.setQueryData(STORAGE_SETTINGS_QUERY_KEY, result);
      setShowForm(false);
      setError(null);
      setForm({ endpoint: "", region: "", bucket: "", accessKeyId: "", secretAccessKey: "" });
    },
    onError: () => setError(t("storage.errGeneric")),
  });

  const disableMutation = useMutation({
    mutationFn: () => storageSettingsService.disableByos(),
    onSuccess: (result) => {
      queryClient.setQueryData(STORAGE_SETTINGS_QUERY_KEY, result);
      setShowDisableConfirm(false);
    },
    onError: () => setError(t("storage.errGeneric")),
  });

  if (isLoading) return null;

  const enabled = status?.byosStorageEnabled ?? false;
  const formValid = form.endpoint && form.region && form.bucket && form.accessKeyId && form.secretAccessKey;

  return (
    <SettingsCard>
      <h3 className="mb-3 font-display text-sm font-bold text-txt-1">{t("storage.title")}</h3>
      <div className="space-y-3">
        <SRow
          icon={<Gear size={18} />}
          label={t("storage.byosLabel")}
          desc={enabled ? t("storage.byosDescEnabled") : t("storage.byosDescDisabled")}
          right={<Switch checked={enabled} className="pointer-events-none" />}
          onClick={() => (enabled ? setShowDisableConfirm(true) : setShowForm(true))}
        />
      </div>

      {showForm && (
        <div className="mt-4 space-y-3 rounded-xl border border-border bg-ink-300/40 p-4">
          <div>
            <div className="font-display text-sm font-semibold text-txt-1">{t("storage.formTitle")}</div>
            <p className="mt-1 text-[13px] text-txt-3">{t("storage.formDesc")}</p>
          </div>
          <SInput label={t("storage.endpoint")} value={form.endpoint} onChange={(v) => setForm((f) => ({ ...f, endpoint: v }))} />
          <SInput label={t("storage.region")} value={form.region} onChange={(v) => setForm((f) => ({ ...f, region: v }))} />
          <SInput label={t("storage.bucket")} value={form.bucket} onChange={(v) => setForm((f) => ({ ...f, bucket: v }))} />
          <SInput label={t("storage.accessKeyId")} value={form.accessKeyId} onChange={(v) => setForm((f) => ({ ...f, accessKeyId: v }))} />
          <SInput
            label={t("storage.secretAccessKey")}
            type="password"
            value={form.secretAccessKey}
            onChange={(v) => setForm((f) => ({ ...f, secretAccessKey: v }))}
          />

          <SRow
            icon={<Gear size={18} />}
            label={t("storage.migrateExisting")}
            desc={t("storage.migrateExistingDesc")}
            right={<Switch checked={migrateExisting} className="pointer-events-none" />}
            onClick={() => setMigrateExisting((v) => !v)}
          />

          <FormError message={error ?? ""} />

          <div className="flex gap-2 pt-1">
            <Button
              variant="secondary"
              size="xs"
              onClick={() => enableMutation.mutate()}
              disabled={!formValid || enableMutation.isPending}
            >
              {t("storage.connect")}
            </Button>
            <Button variant="secondary" size="xs" onClick={() => { setShowForm(false); setError(null); }}>
              {t("storage.cancel")}
            </Button>
          </div>
        </div>
      )}

      {enabled && <InfoBanner text={t("storage.byosDescEnabled")} className="mt-3" />}

      {showDisableConfirm && (
        <ConfirmDialog
          title={t("storage.disableCta")}
          message={t("storage.disableConfirm")}
          confirmLabel={t("storage.disableCta")}
          cancelLabel={t("storage.cancel")}
          loading={disableMutation.isPending}
          onConfirm={() => disableMutation.mutate()}
          onCancel={() => setShowDisableConfirm(false)}
        />
      )}
    </SettingsCard>
  );
}

export function StorageSettingsSection() {
  return (
    <PlanGate feature="byos_storage" silent>
      <StorageSettingsCardContent />
    </PlanGate>
  );
}
