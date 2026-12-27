import { jwtDecode } from "jwt-decode";
import type { AssistantProfile, FacultyManagerProfile, StudentProfile, SuperAdminProfile } from "../../../types/SettingsDialog";
import { useAuth } from "../../auth";
import { useProfile } from "./useProfile";
import { useAdminProfile, useFacultyManagerProfile } from "./useProfileQueries";

function tokenEmail(token?: string): string | undefined {
  if (!token) return undefined;
  try {
    return jwtDecode<{ email?: string }>(token).email;
  } catch {
    return undefined;
  }
}

/** Who is signed in, whichever of the four kinds of account it is. */
export function useAccountSummary() {
  const { user } = useAuth();
  const role = user?.role;
  const isAssistant = role === "assistant";
  const isSuperAdmin = role === "super_admin";
  const isFacultyManager = role === "faculty_manager";
  // Managers and admins are kept by someone else, so they have nothing to edit here.
  const canEdit = !isSuperAdmin && !isFacultyManager;

  const own = useProfile(isAssistant, canEdit);
  const manager = useFacultyManagerProfile(isFacultyManager);
  const admin = useAdminProfile(isSuperAdmin);
  const managerProfile = isFacultyManager ? (manager.data as FacultyManagerProfile | undefined) ?? null : null;
  const adminProfile = isSuperAdmin ? (admin.data as SuperAdminProfile | undefined) ?? null : null;
  const profile = isSuperAdmin ? adminProfile : isFacultyManager ? managerProfile : own.profile;

  return {
    user,
    isAssistant,
    isSuperAdmin,
    isFacultyManager,
    canEdit,
    loading: isSuperAdmin ? admin.isLoading : isFacultyManager ? manager.isLoading : own.loading,
    failed: Boolean(isSuperAdmin ? admin.isError : isFacultyManager ? manager.isError : own.error),
    retry: () => { void (isSuperAdmin ? admin.refetch() : isFacultyManager ? manager.refetch() : own.retry()); },
    firstName: profile?.firstName ?? user?.firstName ?? "",
    lastName: profile?.lastName ?? user?.lastName ?? "",
    email: profile?.email ?? tokenEmail(user?.token) ?? "-",
    group: isAssistant ? null : (own.profile as StudentProfile | null)?.grupa ?? null,
    createdAt: profile?.createdAt ?? null,
    // Student sign-ins are not stored per account, so there is nothing to show for them.
    lastLoginAt: isSuperAdmin || isFacultyManager || isAssistant ? (profile as AssistantProfile | null)?.lastLoginAt ?? null : null,
    security: isSuperAdmin ? adminProfile : managerProfile,
    securityFailed: isSuperAdmin ? admin.isError : isFacultyManager ? manager.isError : false,
    retrySecurity: isSuperAdmin || isFacultyManager
      ? () => { void (isSuperAdmin ? admin.refetch() : manager.refetch()); }
      : undefined,
  };
}
