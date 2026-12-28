// Institution-plan-only: lets a faculty/university admin opt into Bring Your Own
// Storage (BYOS) - new file uploads go to their own S3-compatible bucket instead
// of Tapiz's shared storage. Silent PlanGate: irrelevant for starter/pro admins,
// so no upgrade prompt clutters their settings.
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNamespace } from "../../../../i18n/useNamespace";
import { storageSettingsService } from "@stative/sdk/storage-settings";
import { SettingsBlock } from "../shared/SettingsBlock";
import { SInput } from "../shared/SInput";
import { Button, Check, FormError, InfoBanner, Gear, ConfirmDialog, RefreshCw, Switch, WarningTriangle, X } from "@stative/ui";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { useToast } from "../../../../shared/hooks/useToast";
import { useFileStorageOff } from "../../../../shared/hooks/useFileStorageOff";
import { FileStorageNotice } from "../../../../shared/components/shared/FileStorageNotice";

const STORAGE_SETTINGS_QUERY_KEY = ["storageSettings", "current"];

function StorageSettingsContent() {
  const { t } = useNamespace("settings");
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const storageOff = useFileStorageOff();
  const [showForm, setShowForm] = useState(false);
  const [showDisableConfirm, setShowDisableConfirm] = useState(false);
  const [form, setForm] = useState({ endpoint: "", region: "", bucket: "", accessKeyId: "", secretAccessKey: "" });
  const [migrateExisting, setMigrateExisting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: status, isLoading, isError, refetch } = useQuery({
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
      showToast(t("storage.successEnabled"), true);
    },
    onError: () => setError(t("storage.errGeneric")),
  });

  const disableMutation = useMutation({
    mutationFn: () => storageSettingsService.disableByos(),
    onSuccess: (result) => {
      queryClient.setQueryData(STORAGE_SETTINGS_QUERY_KEY, result);
      setShowDisableConfirm(false);
      showToast(t("storage.successDisabled"), true);
    },
    onError: () => setError(t("storage.errGeneric")),
  });

  if (isLoading) {
    return (
      <div className="py-3">
        <PageLoadingState size="compact" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="py-3">
        <div className="flex items-center gap-3 rounded-xl border border-warn/30 bg-warn/4 px-4 py-4" role="alert">
          <WarningTriangle size={17} className="text-warn" />
          <span className="min-w-0 flex-1 text-xs-plus text-txt-3">{t("storage.errGeneric")}</span>
          <Button variant="secondary" size="xs" icon={<RefreshCw size={13} />} onClick={() => void refetch()}>
            {t("notifications.retry")}
          </Button>
        </div>
      </div>
    );
  }

  const enabled = status?.byosStorageEnabled ?? false;
  const formValid = form.endpoint && form.region && form.bucket && form.accessKeyId && form.secretAccessKey;

  return (
    <div className="py-3">
      <FileStorageNotice className="mb-3" />
      <div className="tapiz-card overflow-hidden">
        <div className="flex min-h-21 items-center gap-3.5 px-4 py-4">
          <span className="tapiz-icon-tile grid size-10 shrink-0 place-items-center rounded-xl"><Gear size={18} /></span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-txt-1">{t("storage.byosLabel")}</div>
            <div className="mt-1 text-xs-plus leading-relaxed text-txt-2">{enabled ? t("storage.byosDescEnabled") : t("storage.byosDescDisabled")}</div>
          </div>
          <Switch checked={enabled} disabled={storageOff} onChange={() => (enabled ? setShowDisableConfirm(true) : setShowForm(true))} />
        </div>
      </div>

      {showForm && (
        <div className="mt-4 space-y-5 rounded-2xl border border-(--tapiz-selected-border) bg-ink-000/45 p-4 shadow-sm sm:p-5">
          <div>
            <div className="font-display text-sm font-semibold text-txt-1">{t("storage.formTitle")}</div>
            <p className="mt-1 text-xs-plus text-txt-2">{t("storage.formDesc")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <SInput label={t("storage.endpoint")} value={form.endpoint} autoComplete="url" onChange={(v) => setForm((f) => ({ ...f, endpoint: v }))} />
            </div>
            <SInput label={t("storage.region")} value={form.region} autoComplete="off" onChange={(v) => setForm((f) => ({ ...f, region: v }))} />
            <SInput label={t("storage.bucket")} value={form.bucket} autoComplete="off" onChange={(v) => setForm((f) => ({ ...f, bucket: v }))} />
            <SInput label={t("storage.accessKeyId")} value={form.accessKeyId} autoComplete="off" onChange={(v) => setForm((f) => ({ ...f, accessKeyId: v }))} />
            <SInput
              label={t("storage.secretAccessKey")}
              type="password"
              value={form.secretAccessKey}
              autoComplete="new-password"
              onChange={(v) => setForm((f) => ({ ...f, secretAccessKey: v }))}
            />
          </div>

          <div className="overflow-hidden rounded-xl border border-border/70 bg-ink-100/55">
            <div className="flex min-h-21 items-center gap-3.5 px-4 py-4">
              <span className="tapiz-icon-tile grid size-10 shrink-0 place-items-center rounded-xl"><Gear size={18} /></span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-txt-1">{t("storage.migrateExisting")}</div>
                <div className="mt-1 text-xs-plus leading-relaxed text-txt-2">{t("storage.migrateExistingDesc")}</div>
              </div>
              <Switch checked={migrateExisting} onChange={setMigrateExisting} />
            </div>
          </div>

          <FormError message={error ?? ""} />

          <div className="flex flex-col-reverse gap-2 border-t border-border/60 pt-4 sm:flex-row sm:justify-end">
            <Button
              className="w-full sm:w-auto sm:min-w-40"
              variant="primary"
              size="sm"
              icon={<Check size={13} />}
              onClick={() => enableMutation.mutate()}
              disabled={storageOff || !formValid || enableMutation.isPending}
            >
              {t("storage.connect")}
            </Button>
            <Button className="w-full sm:w-auto sm:min-w-32" variant="secondary" size="sm" icon={<X size={13} />} onClick={() => { setShowForm(false); setError(null); }}>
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
    </div>
  );
}

export function StorageSettingsSection() {
  const { t } = useNamespace("settings");
  return (
    <SettingsBlock icon={<Gear size={16} />} title={t("storage.title")}>
      <StorageSettingsContent />
    </SettingsBlock>
  );
}
