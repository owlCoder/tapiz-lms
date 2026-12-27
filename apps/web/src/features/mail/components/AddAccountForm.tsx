import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BaseModal, Button, Check, FormError, InfoBanner, Input, Mail, Select, X, Zap } from "@tapizlabs/ui";
import type { MailboxSecurity } from "@tapizlabs/sdk/mailbox";
import { useApiError } from "../../../shared/hooks/useApiError";
import { useCreateMailAccount, useMailPresets, useTestMailConnection } from "../hooks/useMailbox";

interface AddAccountFormProps {
  isOpen: boolean;
  onDone: (ok: boolean) => void;
}

const labelCls = "mb-1.5 block text-xs font-semibold text-txt-3";

interface FormState {
  presetId: string;
  email: string;
  displayName: string;
  imapHost: string;
  imapPort: string;
  imapSecurity: MailboxSecurity;
  smtpHost: string;
  smtpPort: string;
  smtpSecurity: MailboxSecurity;
  username: string;
  imapPassword: string;
  smtpPassword: string;
}

const EMPTY_FORM: FormState = {
  presetId: "",
  email: "",
  displayName: "",
  imapHost: "",
  imapPort: "993",
  imapSecurity: "SSL_TLS",
  smtpHost: "",
  smtpPort: "587",
  smtpSecurity: "STARTTLS",
  username: "",
  imapPassword: "",
  smtpPassword: "",
};

export function AddAccountForm({ isOpen, onDone }: AddAccountFormProps) {
  const { t } = useTranslation("mail");
  const { resolveApiError } = useApiError();
  const { data: presets = [] } = useMailPresets();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ imapOk: boolean; smtpOk: boolean } | null>(null);

  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (isOpen !== prevOpen) {
    setPrevOpen(isOpen);
    if (isOpen) {
      setForm(EMPTY_FORM);
      setError(null);
      setTestResult(null);
    }
  }

  const { mutate: createAccount, isPending: isCreating } = useCreateMailAccount();
  const { mutate: testConnection, isPending: isTesting } = useTestMailConnection();

  const selectedPreset = presets.find((p) => p.id === form.presetId);
  const isCustom = form.presetId === "custom" || form.presetId === "";

  const applyPreset = (presetId: string) => {
    const preset = presets.find((p) => p.id === presetId);
    setForm((prev) => ({
      ...prev,
      presetId,
      imapHost: preset?.imapHost ?? prev.imapHost,
      imapPort: preset?.imapPort ? String(preset.imapPort) : prev.imapPort,
      imapSecurity: preset?.imapSecurity ?? prev.imapSecurity,
      smtpHost: preset?.smtpHost ?? prev.smtpHost,
      smtpPort: preset?.smtpPort ? String(preset.smtpPort) : prev.smtpPort,
      smtpSecurity: preset?.smtpSecurity ?? prev.smtpSecurity,
    }));
    setTestResult(null);
  };

  const buildConnectionParams = () => ({
    imapHost: form.imapHost,
    imapPort: Number(form.imapPort),
    imapSecurity: form.imapSecurity,
    smtpHost: form.smtpHost,
    smtpPort: Number(form.smtpPort),
    smtpSecurity: form.smtpSecurity,
    username: form.username,
    imapPassword: form.imapPassword,
    smtpPassword: form.smtpPassword || undefined,
  });

  const validateBase = (): string | null => {
    if (!form.email) return t("addAccount.errors.emailRequired");
    if (!form.imapHost || !form.smtpHost) return t("addAccount.errors.hostRequired");
    if (!form.username) return t("addAccount.errors.usernameRequired");
    if (!form.imapPassword) return t("addAccount.errors.passwordRequired");
    return null;
  };

  const handleTestConnection = () => {
    setError(null);
    const validationError = validateBase();
    if (validationError) { setError(validationError); return; }
    testConnection(buildConnectionParams(), {
      onSuccess: (result) => {
        setTestResult({ imapOk: result.imapOk, smtpOk: result.smtpOk });
        if (!result.imapOk || !result.smtpOk) {
          setError(t("addAccount.errors.testFailed"));
        }
      },
      onError: (err) => {
        setTestResult(null);
        setError(resolveApiError(err, t("addAccount.errors.testFailed")));
      },
    });
  };

  const handleSubmit = () => {
    setError(null);
    const validationError = validateBase();
    if (validationError) { setError(validationError); return; }
    if (!testResult || !testResult.imapOk || !testResult.smtpOk) {
      setError(t("addAccount.errors.testRequired"));
      return;
    }
    createAccount(
      {
        email: form.email,
        displayName: form.displayName || undefined,
        ...buildConnectionParams(),
      },
      {
        onSuccess: () => onDone(true),
        onError: (err) => setError(resolveApiError(err, t("addAccount.errors.createError"))),
      },
    );
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={() => onDone(false)}
      size="2xl"
      title={t("addAccount.title")}
      subtitle={t("addAccount.subtitle")}
      icon={<Mail size={20} />}
      footer={
        <>
          <Button type="button" variant="ghost" icon={<X size={14} />} onClick={() => onDone(false)}>{t("addAccount.cancel")}</Button>
          <Button type="button" variant="secondary" icon={<Zap size={14} />} loading={isTesting} onClick={handleTestConnection}>
            {isTesting ? t("addAccount.testing") : t("addAccount.testConnection")}
          </Button>
          <Button type="button" icon={<Check size={14} />} loading={isCreating} onClick={handleSubmit}>
            {isCreating ? t("addAccount.saving") : t("addAccount.save")}
          </Button>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <InfoBanner text={t("addAccount.privacyNotice")} />

        <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 md:gap-6">
          <div className="space-y-4">
            <div>
              <label className={labelCls}>{t("addAccount.presetLabel")}</label>
              <Select value={form.presetId} onChange={(e) => applyPreset(e.target.value)}>
                <option value="">{t("addAccount.presetPlaceholder")}</option>
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>{preset.label}</option>
                ))}
              </Select>
              {selectedPreset?.notes ? (
                <p className="mt-1.5 text-xs text-txt-3">{selectedPreset.notes}</p>
              ) : null}
            </div>

            <div>
              <label className={labelCls}>{t("addAccount.emailLabel")}</label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </div>

            <div>
              <label className={labelCls}>{t("addAccount.displayNameLabel")}</label>
              <Input
                value={form.displayName}
                onChange={(e) => setForm((prev) => ({ ...prev, displayName: e.target.value }))}
              />
            </div>

            <div>
              <label className={labelCls}>{t("addAccount.usernameLabel")}</label>
              <Input
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="space-y-4">
            {isCustom && (
              <>
                <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
                  <div>
                    <label className={labelCls}>{t("addAccount.imapHostLabel")}</label>
                    <Input
                      value={form.imapHost}
                      onChange={(e) => setForm((prev) => ({ ...prev, imapHost: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("addAccount.imapPortLabel")}</label>
                    <Input
                      type="number"
                      value={form.imapPort}
                      onChange={(e) => setForm((prev) => ({ ...prev, imapPort: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-[minmax(0,1fr)_6rem] gap-3">
                  <div>
                    <label className={labelCls}>{t("addAccount.smtpHostLabel")}</label>
                    <Input
                      value={form.smtpHost}
                      onChange={(e) => setForm((prev) => ({ ...prev, smtpHost: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className={labelCls}>{t("addAccount.smtpPortLabel")}</label>
                    <Input
                      type="number"
                      value={form.smtpPort}
                      onChange={(e) => setForm((prev) => ({ ...prev, smtpPort: e.target.value }))}
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className={labelCls}>{t("addAccount.passwordLabel")}</label>
              <Input
                type="password"
                value={form.imapPassword}
                onChange={(e) => setForm((prev) => ({ ...prev, imapPassword: e.target.value }))}
                required
              />
          </div>

        <div>
          <label className={labelCls}>{t("addAccount.smtpPasswordLabel")}</label>
          <Input
            type="password"
            value={form.smtpPassword}
            onChange={(e) => setForm((prev) => ({ ...prev, smtpPassword: e.target.value }))}
            placeholder={t("addAccount.smtpPasswordPlaceholder")}
          />
        </div>

          </div>
        </div>

        {testResult ? (
          <div className="rounded-md border border-border bg-ink-400 p-3 text-xs">
            <p className={testResult.imapOk ? "text-txt-2" : "text-warn"}>
              {t("addAccount.imapStatus", { status: testResult.imapOk ? t("addAccount.ok") : t("addAccount.failed") })}
            </p>
            <p className={testResult.smtpOk ? "text-txt-2" : "text-warn"}>
              {t("addAccount.smtpStatus", { status: testResult.smtpOk ? t("addAccount.ok") : t("addAccount.failed") })}
            </p>
          </div>
        ) : null}

        <FormError message={error} />
        <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
      </form>
    </BaseModal>
  );
}
