import { useState } from "react";
import { Button, History, Key, Link2, Lock, QrCode, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../auth";
import type { FacultyManagerProfile, SuperAdminProfile } from "../../../types/SettingsDialog";
import { SessionsSubSection } from "../../../shared/components/shared/SessionsSubSection";
import { useAdminProfile, useFacultyManagerProfile } from "../hooks/useProfileQueries";
import { ConnectedAppsSection } from "./ConnectedAppsSection";
import { PasskeysSection } from "./PasskeysSection";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { QrScannerModal } from "./QrScannerModal";
import { SignInHistorySection } from "./SignInHistorySection";
import { TwoFactorRow } from "./TwoFactorRow";
import { SettingsDisclosure } from "./shared/SettingsDisclosure";
import { SettingsPageSection } from "./shared/SettingsPageSection";

type SecurityItem = "password" | "passkeys" | "sessions" | "sign-ins" | "connected-apps" | null;

export function SecuritySection() {
  const { t } = useNamespace("settings");
  const { t: tDashboard } = useNamespace("dashboard");
  const { user } = useAuth();
  const [expanded, setExpanded] = useState<SecurityItem>(null);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const isAssistant = user?.role === "assistant";
  const isSuperAdmin = user?.role === "super_admin";
  const isFacultyManager = user?.role === "faculty_manager";
  const {
    data: fmProfileData,
    isError: fmProfileError,
    refetch: retryFmProfile,
  } = useFacultyManagerProfile(isFacultyManager);
  const {
    data: adminProfileData,
    isError: adminProfileError,
    refetch: retryAdminProfile,
  } = useAdminProfile(isSuperAdmin);
  const securityProfile = isSuperAdmin
    ? (adminProfileData as SuperAdminProfile | undefined)
    : isFacultyManager
      ? (fmProfileData as FacultyManagerProfile | undefined)
      : undefined;
  const roleLabel = isSuperAdmin
    ? t("roles.superAdmin")
    : isFacultyManager
      ? t("roles.facultyManager")
      : isAssistant
        ? t("roles.assistant")
        : t("roles.student");

  const toggle = (item: Exclude<SecurityItem, null>) =>
    setExpanded((current) => current === item ? null : item);

  return (
    <div>
      <SettingsPageSection
        title={t("security.signInTitle")}
        description={t("security.signInDesc")}
      >
        <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/48 shadow-sm">
          <SettingsDisclosure
            id="security-password"
            icon={<Lock size={17} />}
            title={t("account.changePassword")}
            description={t("account.changePasswordDesc")}
            open={expanded === "password"}
            onToggle={() => toggle("password")}
          >
            <PasswordChangeForm
              onBack={() => setExpanded(null)}
              isAssistant={isAssistant}
              showIntro={false}
            />
          </SettingsDisclosure>

          <div className="border-b border-border/70 last:border-b-0">
            <TwoFactorRow
              twoFactorEnabled={securityProfile?.twoFactorEnabled}
              twoFactorMethod={securityProfile?.twoFactorMethod}
              statusError={isSuperAdmin ? adminProfileError : isFacultyManager ? fmProfileError : false}
              onRetryStatus={isSuperAdmin
                ? () => { void retryAdminProfile(); }
                : isFacultyManager
                  ? () => { void retryFmProfile(); }
                  : undefined}
              compact
            />
          </div>

          <SettingsDisclosure
            id="security-passkeys"
            icon={<Key size={17} />}
            title={tDashboard("passkeys.title")}
            description={tDashboard("passkeys.explainer")}
            open={expanded === "passkeys"}
            onToggle={() => toggle("passkeys")}
          >
            <PasskeysSection />
          </SettingsDisclosure>
        </div>
      </SettingsPageSection>

      <SettingsPageSection
        title={t("security.activityTitle")}
        description={t("security.activityDesc")}
      >
        <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/48 shadow-sm">
          <SettingsDisclosure
            id="security-sessions"
            icon={<Shield size={17} />}
            title={t("account.activeSession")}
            description={t("account.activeSessionDesc")}
            open={expanded === "sessions"}
            onToggle={() => toggle("sessions")}
          >
            <SessionsSubSection roleLabel={roleLabel} />
          </SettingsDisclosure>
          <SettingsDisclosure
            id="security-sign-ins"
            icon={<History size={17} />}
            title={tDashboard("signIns.title")}
            description={tDashboard("signIns.desc")}
            open={expanded === "sign-ins"}
            onToggle={() => toggle("sign-ins")}
          >
            <SignInHistorySection />
          </SettingsDisclosure>
        </div>
      </SettingsPageSection>

      <SettingsPageSection
        title={t("security.connectionsTitle")}
        description={t("security.connectionsDesc")}
      >
        <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/48 shadow-sm">
          <div className="grid min-h-[5.25rem] grid-cols-[2.5rem_minmax(0,1fr)] items-start gap-x-3.5 gap-y-3 border-b border-border/70 px-4 py-4 sm:grid-cols-[2.5rem_minmax(0,1fr)_auto] sm:items-center">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-300/9 text-primary-300">
              <QrCode size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-txt-1">{t("account.qrLogin")}</div>
              <div className="mt-1 text-xs-plus leading-relaxed text-txt-2">{t("account.qrLoginDesc")}</div>
            </div>
            <Button
              className="col-start-2 w-full sm:col-start-3 sm:w-auto"
              variant="primary"
              size="sm"
              icon={<QrCode size={14} />}
              onClick={() => setShowQrScanner(true)}
            >
              {t("account.qrScanning")}
            </Button>
          </div>
          <SettingsDisclosure
            id="security-connected-apps"
            icon={<Link2 size={17} />}
            title={t("account.connectedApps")}
            description={t("account.connectedAppsDesc")}
            open={expanded === "connected-apps"}
            onToggle={() => toggle("connected-apps")}
          >
            <ConnectedAppsSection />
          </SettingsDisclosure>
        </div>
      </SettingsPageSection>

      {showQrScanner ? <QrScannerModal onClose={() => setShowQrScanner(false)} /> : null}
    </div>
  );
}
