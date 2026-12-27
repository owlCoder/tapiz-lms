import { useState } from "react";
import { BaseModal, Button, History, Laptop, Lock, QrCode, Shield, Ban } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useAccountSummary } from "../../hooks/useAccountSummary";
import { ActiveSessionsSection } from "../ActiveSessionsSection";
import { DeactivationDialog } from "../DeactivationDialog";
import { SettingLine } from "../shared/SettingLine";
import { SettingsBlock } from "../shared/SettingsBlock";
import { PasswordDialog } from "./PasswordDialog";
import { QrScannerModal } from "./QrScannerModal";
import { SignInHistorySection } from "./SignInHistorySection";
import { TwoFactorLine } from "./TwoFactorLine";

type Open = "password" | "sessions" | "signIns" | "qr" | "deactivate" | null;

export function SecurityBlock() {
  const { t } = useNamespace("settings");
  const { t: tDashboard } = useNamespace("dashboard");
  const account = useAccountSummary();
  const [open, setOpen] = useState<Open>(null);
  const close = () => setOpen(null);

  return (
    <SettingsBlock help="security" icon={<Shield size={16} />} title={t("page.security")}>
      <SettingLine label={t("account.changePassword")}>
        <Button variant="secondary" size="sm" icon={<Lock size={14} />} onClick={() => setOpen("password")}>{t("overview.change")}</Button>
      </SettingLine>
      <TwoFactorLine
        twoFactorEnabled={account.security?.twoFactorEnabled}
        twoFactorMethod={account.security?.twoFactorMethod}
        statusError={account.securityFailed}
        onRetryStatus={account.retrySecurity}
      />
      <SettingLine label={t("account.activeSession")}>
        <Button variant="secondary" size="sm" icon={<Laptop size={14} />} onClick={() => setOpen("sessions")}>{t("overview.show")}</Button>
      </SettingLine>
      <SettingLine label={tDashboard("signIns.title")}>
        <Button variant="secondary" size="sm" icon={<History size={14} />} onClick={() => setOpen("signIns")}>{t("overview.show")}</Button>
      </SettingLine>
      <SettingLine label={t("account.qrLogin")} hint={t("overview.qrHint")}>
        <Button variant="secondary" size="sm" icon={<QrCode size={14} />} onClick={() => setOpen("qr")}>{t("overview.scan")}</Button>
      </SettingLine>
      {account.canEdit ? (
        <SettingLine label={t("account.deactivate")} danger>
          <Button variant="ghost" size="sm" icon={<Ban size={14} />} onClick={() => setOpen("deactivate")}>{t("deactivation.confirm")}</Button>
        </SettingLine>
      ) : null}

      {open === "password" ? <PasswordDialog isAssistant={account.isAssistant} onClose={close} /> : null}
      {open === "sessions" ? (
        <BaseModal isOpen size="lg" icon={<Laptop size={18} />} title={t("account.activeSession")} subtitle={t("account.activeSessionDesc")} onClose={close}>
          <ActiveSessionsSection />
        </BaseModal>
      ) : null}
      {open === "signIns" ? (
        <BaseModal isOpen size="lg" icon={<History size={18} />} title={tDashboard("signIns.title")} subtitle={tDashboard("signIns.desc")} onClose={close}>
          <SignInHistorySection />
        </BaseModal>
      ) : null}
      {open === "qr" ? <QrScannerModal onClose={close} /> : null}
      {open === "deactivate" ? <DeactivationDialog isAssistant={account.isAssistant} onClose={close} /> : null}
    </SettingsBlock>
  );
}
