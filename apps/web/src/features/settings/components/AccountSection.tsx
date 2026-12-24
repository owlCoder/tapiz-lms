import { useState } from "react";
import { PageLoadingState } from "../../../shared/components/ui/skeleton/PageLoadingState";
import { jwtDecode } from "jwt-decode";
import {
  Ban,
  Button,
  Calendar,
  Check,
  Clock,
  Copy,
  Edit,
  Faculty,
  Mail,
  RefreshCw,
  StatusBadge,
  University,
  WarningTriangle,
} from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useAuth } from "../../auth";
import type {
  AssistantProfile,
  FacultyManagerProfile,
  StudentProfile,
  SuperAdminProfile,
} from "../../../types/SettingsDialog";
import { formatDateTime } from "../../../utils/date";
import { useProfile } from "../hooks/useProfile";
import { useAdminProfile, useFacultyManagerProfile } from "../hooks/useProfileQueries";
import { DeactivationForm } from "./DeactivationForm";
import { ProfileEditForm } from "./ProfileEditForm";
import { StorageSettingsSection } from "./storage/StorageSettingsSection";
import { SettingsDisclosure } from "./shared/SettingsDisclosure";
import { SettingsPageSection } from "./shared/SettingsPageSection";

type ExpandedAccountItem = "profile" | "deactivate" | null;

function getTokenEmail(token?: string): string | undefined {
  if (!token) return undefined;
  try {
    return jwtDecode<{ email?: string }>(token).email;
  } catch {
    return undefined;
  }
}

export function AccountSection() {
  const { t } = useNamespace("settings");
  const { t: tDashboard } = useNamespace("dashboard");
  const { t: tCommon } = useNamespace("common");
  const { user } = useAuth();
  const [expanded, setExpanded] = useState<ExpandedAccountItem>(null);
  const [emailCopied, setEmailCopied] = useState(false);
  const isAssistant = user?.role === "assistant";
  const isSuperAdmin = user?.role === "super_admin";
  const isFacultyManager = user?.role === "faculty_manager";
  const canEditProfile = !isSuperAdmin && !isFacultyManager;

  const {
    profile,
    loading: profileLoading,
    error: profileError,
    retry: retryProfile,
  } = useProfile(isAssistant, canEditProfile);
  const {
    data: fmProfileData,
    isLoading: fmLoading,
    isError: fmError,
    refetch: retryFmProfile,
  } = useFacultyManagerProfile(isFacultyManager);
  const {
    data: adminProfileData,
    isLoading: adminLoading,
    isError: adminError,
    refetch: retryAdminProfile,
  } = useAdminProfile(isSuperAdmin);
  const fmProfile = isFacultyManager ? (fmProfileData as FacultyManagerProfile | undefined) ?? null : null;
  const adminProfile = isSuperAdmin ? (adminProfileData as SuperAdminProfile | undefined) ?? null : null;
  const isLoading = isSuperAdmin ? adminLoading : isFacultyManager ? fmLoading : profileLoading;
  const isError = isSuperAdmin ? adminError : isFacultyManager ? fmError : profileError;
  const retry = isSuperAdmin ? retryAdminProfile : isFacultyManager ? retryFmProfile : retryProfile;

  if (isLoading) {
    return <PageLoadingState />;
  }

  if (isError) {
    return (
      <div className="flex min-h-40 items-center gap-3 rounded-2xl border border-warn/30 bg-warn/5 px-5 py-5" role="alert">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-warn/10 text-warn">
          <WarningTriangle size={18} />
        </span>
        <p className="min-w-0 flex-1 text-sm leading-relaxed text-txt-2">
          {t("profile.loadError", { defaultValue: "Podaci naloga trenutno nisu dostupni. Pokušajte ponovo." })}
        </p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={14} />}
          onClick={() => void retry()}
        >
          {t("notifications.retry")}
        </Button>
      </div>
    );
  }

  const activeProfile = isSuperAdmin ? adminProfile : isFacultyManager ? fmProfile : profile;
  const firstName = activeProfile?.firstName ?? user?.firstName ?? "";
  const lastName = activeProfile?.lastName ?? user?.lastName ?? "";
  const displayName = `${firstName} ${lastName}`.trim() || "-";
  const displayEmail = activeProfile?.email ?? getTokenEmail(user?.token) ?? "-";
  const initials = `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase() || "??";
  const roleLabel = isSuperAdmin
    ? t("roles.superAdmin")
    : isFacultyManager
      ? t("roles.facultyManager")
      : isAssistant
        ? t("roles.assistant")
        : t("roles.student");
  const lastLoginAt = isSuperAdmin
    ? adminProfile?.lastLoginAt ?? null
    : isFacultyManager
      ? fmProfile?.lastLoginAt ?? null
      : (activeProfile as AssistantProfile | null)?.lastLoginAt ?? null;
  const hasLastLogin = isSuperAdmin || isFacultyManager || isAssistant;
  const universityName = user?.universityName ?? user?.universityShortName ?? "-";
  const facultyName = user?.facultyName ?? user?.facultyShortName ?? "-";
  const facultyInitials = (user?.facultyShortName ?? facultyName)
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();

  const toggle = (item: Exclude<ExpandedAccountItem, null>) =>
    setExpanded((current) => current === item ? null : item);

  return (
    <div>
      <SettingsPageSection
        title={t("account.personalData")}
        // The page subtitle already shows the account description; students would see it twice.
        description={isAssistant ? t("profile.descAssistant") : undefined}
      >
        <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/48 shadow-sm">
          <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center">
            <div className="grid size-14 shrink-0 place-items-center rounded-full border border-(--tapiz-selected-border) bg-(--tapiz-selected-soft) text-sm font-bold text-txt-1">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-semibold text-txt-1">{displayName}</div>
              <div className="mt-1"><StatusBadge variant="active" label={roleLabel} /></div>
            </div>
          </div>

          <dl className="settings-detail-list divide-y divide-border/50 border-t border-border/50">
            <div className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] gap-2 px-5 py-3.5 sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-center">
              <dt className="col-span-2 inline-flex items-center gap-2 text-sm font-medium text-txt-2 sm:col-span-1">
                <Mail size={14} className="text-txt-3" />
                {tDashboard("profileCard.email", { defaultValue: "Email" })}
              </dt>
              <dd className="col-span-2 flex min-w-0 items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-txt-1">{displayEmail}</span>
                <button
                  type="button"
                  className="grid size-8 place-items-center rounded-lg text-txt-3 outline-none transition-colors duration-150 hover:bg-ink-200 hover:text-primary-300 focus-visible:ring-2 focus-visible:ring-primary-300 motion-reduce:transition-none"
                  aria-label={emailCopied
                    ? tDashboard("profileCard.copied")
                    : tDashboard("profileCard.copyEmail")}
                  title={emailCopied
                    ? tDashboard("profileCard.copied")
                    : tDashboard("profileCard.copyEmail")}
                  onClick={() => {
                    void navigator.clipboard.writeText(displayEmail).then(() => {
                      setEmailCopied(true);
                      window.setTimeout(() => setEmailCopied(false), 1800);
                    });
                  }}
                >
                  {emailCopied ? <Check size={14} className="text-good" /> : <Copy size={13} />}
                </button>
              </dd>
            </div>
            {/* Student sign-ins are not stored per account, so the row would always read "never". */}
            {hasLastLogin ? (
              <div className="grid min-h-14 gap-1 px-5 py-3.5 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-4">
                <dt className="inline-flex items-center gap-2 text-sm font-medium text-txt-2">
                  <Clock size={14} className="text-txt-3" />
                  {tDashboard("profileCard.lastLogin")}
                </dt>
                <dd className="text-sm font-semibold text-txt-1">{formatDateTime(lastLoginAt)}</dd>
              </div>
            ) : null}
            {activeProfile?.createdAt ? (
              <div className="grid min-h-14 gap-1 px-5 py-3.5 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-4">
                <dt className="inline-flex items-center gap-2 text-sm font-medium text-txt-2">
                  <Calendar size={14} className="text-txt-3" />
                  {tDashboard("profileCard.created")}
                </dt>
                <dd className="text-sm font-semibold text-txt-1">{formatDateTime(activeProfile.createdAt)}</dd>
              </div>
            ) : null}
          </dl>

          {canEditProfile ? (
            <div className="border-t border-border/50">
              <SettingsDisclosure
                id="account-profile-edit"
                icon={<Edit size={17} />}
                title={t("account.editData")}
                description={isAssistant ? t("account.editDataDescAssistant") : t("account.editDataDescStudent")}
                open={expanded === "profile"}
                onToggle={() => toggle("profile")}
              >
                <ProfileEditForm
                  isAssistant={isAssistant}
                  initialFirstName={profile?.firstName ?? user?.firstName ?? ""}
                  initialLastName={profile?.lastName ?? user?.lastName ?? ""}
                  initialEmail={isAssistant ? (profile?.email ?? (displayEmail === "-" ? "" : displayEmail)) : undefined}
                  initialGrupa={!isAssistant ? (profile as StudentProfile | null)?.grupa ?? null : undefined}
                  showIntro={false}
                  onBack={() => setExpanded(null)}
                  onSuccess={() => setExpanded(null)}
                />
              </SettingsDisclosure>
            </div>
          ) : null}
        </div>
      </SettingsPageSection>

      <SettingsPageSection
        title={t("account.institutionTitle")}
        description={t("account.institutionDesc")}
      >
        <div className="settings-surface overflow-hidden rounded-2xl border border-border/55 bg-ink-000/48 shadow-sm">
          <div className="flex items-center gap-4 px-5 py-5">
            <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-border-hi bg-ink-100">
              {user?.facultyLogoUrl ? (
                <img src={user.facultyLogoUrl} alt={facultyName} className="faculty-logo size-full object-contain p-1.5" />
              ) : (
                <span className="text-sm font-bold text-txt-1">{facultyInitials || "—"}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="truncate text-base font-semibold text-txt-1">{facultyName}</div>
              <div className="mt-1 truncate text-sm text-txt-2">{universityName}</div>
            </div>
          </div>
          <dl className="settings-detail-list divide-y divide-border/50 border-t border-border/50">
            <div className="grid min-h-14 gap-1 px-5 py-3.5 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-4">
              <dt className="inline-flex items-center gap-2 text-sm font-medium text-txt-2">
                <University size={14} className="text-txt-3" />
                {tCommon("institutionSetup.universityLabel")}
              </dt>
              <dd className="text-sm font-semibold text-txt-1">{universityName}</dd>
            </div>
            <div className="grid min-h-14 gap-1 px-5 py-3.5 sm:grid-cols-[10rem_1fr] sm:items-center sm:gap-4">
              <dt className="inline-flex items-center gap-2 text-sm font-medium text-txt-2">
                <Faculty size={14} className="text-txt-3" />
                {tCommon("institutionSetup.facultyLabel")}
              </dt>
              <dd className="text-sm font-semibold text-txt-1">{facultyName}</dd>
            </div>
          </dl>
        </div>
      </SettingsPageSection>

      {/* Storage is configured per faculty or university; a super admin bound to neither has nothing to configure. */}
      {(isSuperAdmin || isFacultyManager) && (user?.facultyId || user?.universityId) ? <StorageSettingsSection /> : null}

      {canEditProfile ? (
        <SettingsPageSection
          title={t("account.deactivate")}
          description={t("account.deactivateDesc")}
          danger
        >
          <div className="overflow-hidden rounded-xl border border-warn/35 bg-warn/4">
            <SettingsDisclosure
              id="account-deactivate"
              icon={<Ban size={17} />}
              title={t("account.deactivate")}
              description={t("deactivation.description")}
              open={expanded === "deactivate"}
              onToggle={() => toggle("deactivate")}
              danger
            >
              <DeactivationForm onBack={() => setExpanded(null)} isAssistant={isAssistant} />
            </SettingsDisclosure>
          </div>
        </SettingsPageSection>
      ) : null}
    </div>
  );
}
