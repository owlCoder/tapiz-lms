import { useState } from "react";
import { useAuth } from "../../../hooks/useAuth";
import { Spinner } from "../../icons";
import { DeactivationConfirm } from "./DeactivationConfirm";
import { PasswordChangeForm } from "./PasswordChangeForm";
import { ProfileCard } from "./SettingsProfileCard";
import { SLabel, SDivider, SRow } from "./SettingsSection";
import { TwoFactorRow } from "./TwoFactorRow";
import * as Icon from "../../icons";
import { useProfile } from "../../../hooks/useProfile";

export function AccountSection() {
  const { user } = useAuth();
  const isAssistant = user?.role === "assistant";
  const { profile, loading: profileLoading } = useProfile(isAssistant);
  const [pwView, setPwView] = useState<"menu" | "form">("menu");
  const [showDeact, setShowDeact] = useState(false);

  if (profileLoading) return <div className="flex justify-center py-10"><Spinner /></div>;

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
        icon={<Icon.Lock />}
        label="Promeni lozinku"
        desc="Ažuriraj lozinku za prijavu. Preporučuje se jaka lozinka sa kombinacijom znakova."
        onClick={() => setPwView("form")}
      />
      <TwoFactorRow />

      <SDivider />
      <SLabel>Lični podaci</SLabel>
      <SRow
        icon={<Icon.Ban />} 
        danger
        label="Deaktiviraj nalog"
        desc="Trajno onemogućava pristup. Podaci ostaju sačuvani, ali se više nećeš moći prijaviti."
        onClick={() => setShowDeact(v => !v)}
        right={
          <span style={{ color: "var(--s-danger)", opacity: 0.7, display: "inline-block", transition: "transform .2s", transform: showDeact ? "rotate(90deg)" : "none" }}>
            <Icon.ChevronRight size={13} />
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