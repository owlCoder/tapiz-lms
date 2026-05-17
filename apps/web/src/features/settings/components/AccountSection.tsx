// Settings section for profile info, password change, and account deactivation.
import { useState } from "react";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { Skeleton } from "../../../shared/components/ui/skeleton/Skeleton";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { ProfileCard } from "./SettingsProfileCard";
import { TwoFactorRow } from "./TwoFactorRow";
import { useProfile } from "../../../features/settings/hooks/useProfile";
import { AssistantProfile, StudentProfile } from "../../../types/SettingsDialog";
import { Ban, ChevronRight, Edit, LockIcon, Shield } from "../../../shared/components/icons";
import { SRow } from "./SettingsSection";
import { DeactivationForm } from "./DeactivationForm";
import { SessionsSubSection } from "../../../shared/components/shared/SessionsSubSection";
import { ProfileEditForm } from "./ProfileEditForm";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = "" }) => (
  <div
    className={className}
    style={{
      background: "var(--color-ink-200)",
      border: "1px solid var(--color-border)",
      padding: 16,
    }}
  >
    {children}
  </div>
);

export function AccountSection() {
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";
  const isSuperAdmin = user?.role === "super_admin";
  const { profile, loading: profileLoading } = useProfile(isAssistant);
  const [pwView, setPwView] = useState<"menu" | "form">("menu");
  const [deactView, setDeactView] = useState<"menu" | "form">("menu");
  const [editView, setEditView] = useState(false);
  const [showSessions, setShowSessions] = useState(false);

  if (profileLoading) {
    return (
      <div className="space-y-5 py-4">
        <div className="flex items-center gap-4">
          <Skeleton className="w-16 h-16 rounded-full shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="flex items-center justify-between py-3"
            style={{ borderBottom: "1px solid var(--color-border)" }}
          >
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

  const displayName = isSuperAdmin
    ? `${user?.firstName ?? ""} ${user?.lastName ?? ""}`
    : profile
      ? `${profile.firstName} ${profile.lastName}`
      : `${user?.firstName ?? ""} ${user?.lastName ?? ""}`;
  const displayEmail = isSuperAdmin
    ? (localStorage.getItem("token") ? (() => { try { const t = localStorage.getItem("token")!; const p = JSON.parse(atob(t.split(".")[1])); return p.email ?? "—"; } catch { return "—"; } })() : "—")
    : (profile?.email ?? "—");
  const initials =
    `${(isSuperAdmin ? user?.firstName : (profile?.firstName ?? user?.firstName) ?? "")[0] ?? ""}${
      (isSuperAdmin ? user?.lastName : (profile?.lastName ?? user?.lastName) ?? "")[0] ?? ""
    }`.toUpperCase() || "??";
  const roleLabel = isSuperAdmin ? "Super Admin" : isAssistant ? "Nastavno Osoblje" : "Student";

  if (pwView === "form") {
    return <PasswordChangeForm onBack={() => setPwView("menu")} isAssistant={isAssistant} />;
  }

  if (deactView === "form") {
    return <DeactivationForm onBack={() => setDeactView("menu")} isAssistant={isAssistant} />;
  }

  if (showSessions) {
    return <SessionsSubSection onBack={() => setShowSessions(false)} />;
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
    <div className="space-y-6" style={{ animation: "var(--animate-fade-in-up)" }}>
      {}
      <ProfileCard
        initials={initials}
        displayName={displayName}
        roleLabel={roleLabel}
        displayEmail={displayEmail}
        lastLoginAt={(profile as AssistantProfile | null)?.lastLoginAt ?? null}
        createdAt={profile?.createdAt ?? null}
        isActive={true}
        isAssistant={isAssistant}
      />

      {}
      <Card>
        <h3 className="kicker mb-3" style={{ color: "var(--color-txt-4)" }}>
          Bezbednost
        </h3>
        <div className="space-y-3">
          <SRow
            icon={<LockIcon size={18} />}
            label="Promena lozinke"
            desc="Ažurirajte lozinku za prijavu. Preporučuje se jaka lozinka sa kombinacijom specijalnih karaktera i brojeva."
            onClick={() => setPwView("form")}
            right={<ChevronRight size={14} className="text-gray-400" />}
          />
          <SRow
            icon={<Shield size={18} />}
            label="Aktivna sesija"
            desc="Pregled podataka o trenutnoj prijavi: uredaj, vreme prijave, istek tokena i opcija odjave."
            onClick={() => setShowSessions(true)}
            right={<ChevronRight size={14} className="text-gray-400" />}
          />
          <TwoFactorRow />
        </div>
      </Card>

      {!isSuperAdmin && (
        <Card>
          <h3 className="kicker mb-3" style={{ color: "var(--color-txt-4)" }}>
            Licni podaci
          </h3>
          <div className="space-y-3">
            <SRow
              icon={<Edit size={18} />}
              label="Izmena podataka"
              desc={isAssistant ? "Promenite ime, prezime ili email adresu." : "Promenite ime, prezime ili broj grupe."}
              onClick={() => setEditView(true)}
              right={<ChevronRight size={14} className="text-gray-400" />}
            />
            <SRow
              icon={<Ban size={18} />}
              danger
              label="Deaktiviranje naloga"
              desc="Trajno onemogućava pristup. Podaci ostaju sačuvani, ali se više nećete moći prijaviti."
              onClick={() => setDeactView("form")}
              right={<ChevronRight size={14} className="text-gray-400" />}
            />
          </div>
        </Card>
      )}
    </div>
  );
}