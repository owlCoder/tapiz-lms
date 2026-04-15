import { useState } from "react";
import { useAuth } from "../../../hooks/useAuth";
import { Skeleton } from "../../ui/feedback/Skeleton";
import { DeactivationConfirm } from "./DeactivationConfirm";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { ProfileCard } from "./SettingsProfileCard";
import { SLabel, SDivider, SRow } from "./SettingsSection";
import { TwoFactorRow } from "./TwoFactorRow";
import { useProfile } from "../../../hooks/useProfile";
import { Ban, ChevronRight, LockIcon } from "../../icons";

export function AccountSection() {
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";
  const { profile, loading: profileLoading } = useProfile(isAssistant);
  const [pwView, setPwView] = useState<"menu" | "form">("menu");
  const [showDeact, setShowDeact] = useState(false);

  if (profileLoading) return (
    <div className="space-y-5 py-4">
      <div className="flex items-center gap-4">
        <Skeleton className="w-16 h-16 rounded-full shrink-0" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-56" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      {[0, 1, 2, 3].map(i => (
        <div key={i} className="flex items-center justify-between py-3 border-b border-gray-100">
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-4 w-40" />
          </div>
          <Skeleton className="h-8 w-20 rounded-lg" />
        </div>
      ))}
    </div>
  );

  const displayName = profile ? `${profile.firstName} ${profile.lastName}` : `${user?.firstName ?? ""} ${user?.lastName ?? ""}`;
  const displayEmail = profile?.email ?? "—";
  const initials = `${(profile?.firstName ?? user?.firstName ?? "")[0] ?? ""}${(profile?.lastName ?? user?.lastName ?? "")[0] ?? ""}`.toUpperCase() || "??";
  const roleLabel = isAssistant ? "Nastavno Osoblje" : "Student";

  if (pwView === "form") {
    return <PasswordChangeForm onBack={() => setPwView("menu")} isAssistant={isAssistant} />;
  }

  return (
    <div>
      <SLabel>Profil</SLabel>
      <ProfileCard
        initials={initials}
        displayName={displayName}
        roleLabel={roleLabel}
        displayEmail={displayEmail}
        lastLoginAt={profile?.lastLoginAt ?? null}
        createdAt={profile?.createdAt ?? null}
        isActive={true}
        isAssistant={isAssistant}
      />

      <SDivider />
      <SLabel>Bezbednost</SLabel>
      <SRow
        icon={<LockIcon />}
        label="Promena lozinke"
        desc="Ažurirajte lozinku za prijavu. Preporučuje se jaka lozinka sa kombinacijom specijalnih karaktera i brojeva."
        onClick={() => setPwView("form")}
      />
      <TwoFactorRow />

      <SDivider />
      <SLabel>Lični podaci</SLabel>
      <SRow
        icon={<Ban />} 
        danger
        label="Deaktiviranje naloga"
        desc="Trajno onemogućava pristup. Podaci ostaju sačuvani, ali se više nećete moći prijaviti."
        onClick={() => setShowDeact(v => !v)}
        right={
          <span style={{ color: "var(--s-danger)", opacity: 0.7, display: "inline-block", transition: "transform .2s", transform: showDeact ? "rotate(90deg)" : "none" }}>
            <ChevronRight size={13} />
          </span>
        }
      />
      {showDeact && (
        <DeactivationConfirm 
          onCancel={() => { setShowDeact(false); }} 
          isAssistant={isAssistant} 
        />
      )}
    </div>
  );
}