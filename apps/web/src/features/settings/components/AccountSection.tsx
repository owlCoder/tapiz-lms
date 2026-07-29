// Settings section for profile info, password change, and account deactivation.
import { useState } from "react";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../../features/auth";
import { Skeleton } from "@tapizlabs/ui";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { ProfileCard } from "./SettingsProfileCard";
import { TwoFactorRow } from "./TwoFactorRow";
import { PasskeyRow } from "./PasskeyRow";
import { SignInHistoryRow } from "./SignInHistoryRow";
import { useProfile } from "../hooks/useProfile";
import { useFacultyManagerProfile, useAdminProfile } from "../hooks/useProfileQueries";
import { AssistantProfile, StudentProfile, FacultyManagerProfile, SuperAdminProfile } from "../../../types/SettingsDialog";
import { Ban, ChevronRight, Edit, Link2, Lock, QrCode, Shield } from "@tapizlabs/ui";
import { SRow } from "./shared/SRow";
import { SettingsCard } from "./shared/SettingsCard";
import { DeactivationForm } from "./DeactivationForm";
import { SessionsSubSection } from "../../../shared/components/shared/SessionsSubSection";
import { ProfileEditForm } from "./ProfileEditForm";
import { QrScannerModal } from "./QrScannerModal";
import { StorageSettingsSection } from "./StorageSettingsSection";
import { ConnectedAppsSection } from "./ConnectedAppsSection";


export function AccountSection() {
  const { t } = useNamespace('settings');
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";
  const isSuperAdmin = user?.role === "super_admin";
  const isFacultyManager = user?.role === "faculty_manager";

  const { profile, loading: profileLoading } = useProfile(isAssistant, !isSuperAdmin && !isFacultyManager);
  const { data: fmProfileData, isLoading: fmLoading } = useFacultyManagerProfile(isFacultyManager);
  const { data: adminProfileData, isLoading: adminLoading } = useAdminProfile(isSuperAdmin);

  const fmProfile = isFacultyManager ? (fmProfileData as FacultyManagerProfile | undefined) ?? null : null;
  const adminProfile = isSuperAdmin ? (adminProfileData as SuperAdminProfile | undefined) ?? null : null;

  const [pwView, setPwView] = useState<"menu" | "form">("menu");
  const [deactView, setDeactView] = useState<"menu" | "form">("menu");
  const [editView, setEditView] = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [showConnectedApps, setShowConnectedApps] = useState(false);

  const isLoading = isSuperAdmin ? adminLoading : isFacultyManager ? fmLoading : profileLoading;

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4 rounded-2xl border border-border/55 bg-ink-200/72 p-5">
          <Skeleton className="h-14 w-14 shrink-0 rounded-2xl" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex items-center justify-between rounded-xl border border-border/55 bg-ink-100/48 p-3.5">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-4 w-40" />
            </div>
            <Skeleton className="h-8 w-20" />
          </div>
        ))}
      </div>
    );
  }

  const activeProfile = isSuperAdmin ? adminProfile : isFacultyManager ? fmProfile : profile;
  const firstName = activeProfile?.firstName ?? user?.firstName ?? "";
  const lastName  = activeProfile?.lastName  ?? user?.lastName  ?? "";
  const displayName = `${firstName} ${lastName}`.trim() || "-";
  const displayEmail = activeProfile?.email ?? "-";
  const initials = `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase() || "??";
  const roleLabel = isSuperAdmin ? t("roles.superAdmin") : isFacultyManager ? t("roles.facultyManager") : isAssistant ? t("roles.assistant") : t("roles.student");
  const lastLoginAt = isSuperAdmin
    ? (adminProfile?.lastLoginAt ?? null)
    : isFacultyManager
      ? (fmProfile?.lastLoginAt ?? null)
      : (activeProfile as AssistantProfile | null)?.lastLoginAt ?? null;
  const createdAt = activeProfile?.createdAt ?? null;

  if (pwView === "form") {
    return <PasswordChangeForm onBack={() => setPwView("menu")} isAssistant={isAssistant} />;
  }

  if (deactView === "form") {
    return <DeactivationForm onBack={() => setDeactView("menu")} isAssistant={isAssistant} />;
  }

  if (showSessions) {
    return <SessionsSubSection onBack={() => setShowSessions(false)} />;
  }

  if (showConnectedApps) {
    return <ConnectedAppsSection onBack={() => setShowConnectedApps(false)} />;
  }

  if (editView) {
    return (
      <ProfileEditForm
        isAssistant={isAssistant}
        initialFirstName={profile?.firstName ?? user?.firstName ?? ""}
        initialLastName={profile?.lastName ?? user?.lastName ?? ""}
        initialEmail={isAssistant ? (profile?.email ?? "") : undefined}
        initialGrupa={!isAssistant ? ((profile as StudentProfile | null)?.grupa ?? null) : undefined}
        onBack={() => setEditView(false)}
        onSuccess={() => setEditView(false)}
      />
    );
  }

  return (
    <div className="space-y-4" style={{ animation: "var(--animate-fade-in-up)" }}>
      {}
      <ProfileCard
        initials={initials}
        displayName={displayName}
        roleLabel={roleLabel}
        displayEmail={displayEmail}
        lastLoginAt={lastLoginAt}
        createdAt={createdAt}
        isActive={true}
        isAssistant={isAssistant}
        showDates={isSuperAdmin || isFacultyManager}
      />

      {}
      <SettingsCard>
        <h3 className="mb-3 font-display text-sm-plus font-bold text-txt-1">
          {t("account.security")}
        </h3>
        <div className="space-y-3">
          <SRow
            icon={<Lock size={18} />}
            label={t("account.changePassword")}
            desc={t("account.changePasswordDesc")}
            onClick={() => setPwView("form")}
            right={<ChevronRight size={14} className="text-txt-3" />}
          />
          <SRow
            icon={<Shield size={18} />}
            label={t("account.activeSession")}
            desc={t("account.activeSessionDesc")}
            onClick={() => setShowSessions(true)}
            right={<ChevronRight size={14} className="text-txt-3" />}
          />
          <TwoFactorRow
            twoFactorEnabled={(activeProfile as FacultyManagerProfile | SuperAdminProfile | null)?.twoFactorEnabled ?? undefined}
            twoFactorMethod={(activeProfile as FacultyManagerProfile | SuperAdminProfile | null)?.twoFactorMethod ?? undefined}
          />
          <PasskeyRow />
          <SignInHistoryRow />
          <SRow
            icon={<QrCode size={18} />}
            label={t("account.qrLogin")}
            desc={t("account.qrLoginDesc")}
            onClick={() => setShowQrScanner(true)}
            right={<ChevronRight size={14} className="text-txt-3" />}
          />
          <SRow
            icon={<Link2 size={18} />}
            label={t("account.connectedApps")}
            desc={t("account.connectedAppsDesc")}
            onClick={() => setShowConnectedApps(true)}
            right={<ChevronRight size={14} className="text-txt-3" />}
          />
        </div>
      </SettingsCard>

      {showQrScanner && <QrScannerModal onClose={() => setShowQrScanner(false)} />}

      {(isSuperAdmin || isFacultyManager) && <StorageSettingsSection />}

      {!isSuperAdmin && !isFacultyManager && (
        <SettingsCard>
          <h3 className="mb-3 font-display text-sm-plus font-bold text-txt-1">
            {t("account.personalData")}
          </h3>
          <div className="space-y-3">
            <SRow
              icon={<Edit size={18} />}
              label={t("account.editData")}
              desc={isAssistant ? t("account.editDataDescAssistant") : t("account.editDataDescStudent")}
              onClick={() => setEditView(true)}
              right={<ChevronRight size={14} className="text-txt-3" />}
            />
            <SRow
              icon={<Ban size={18} />}
              danger
              label={t("account.deactivate")}
              desc={t("account.deactivateDesc")}
              onClick={() => setDeactView("form")}
              right={<ChevronRight size={14} className="text-txt-3" />}
            />
          </div>
        </SettingsCard>
      )}
    </div>
  );
}
