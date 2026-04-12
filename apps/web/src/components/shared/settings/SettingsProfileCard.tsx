import { formatDate } from "../../../helpers/settingsDialogHelper";
import { useTheme } from "../../../hooks/useTheme";
import { ProfileCardProps } from "../../../types/SettingsDialog";
import { Mail, Clock, Calendar } from "../../icons";

export function ProfileCard({ 
  initials, displayName, roleLabel, displayEmail, 
  lastLoginAt, createdAt, isActive, isAssistant 
}: ProfileCardProps) {
  const { theme } = useTheme();
  
  return (
    <div className="flex items-center gap-3 px-3 py-3 rounded-xl mb-1"
      style={{ background: "var(--s-surface)", border: "1px solid var(--s-border)" }}>
      <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 select-none"
        style={{ background: "var(--s-accent)" }}>
        {initials}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold truncate" style={{ color: "var(--s-text)" }}>{displayName}</span>
          <span className={`shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${theme === "dark" ? "bg-primary-500" : "bg-primary-300"} text-primary-700`}>
            {roleLabel}
          </span>
        </div>
        
        <div className="flex items-center gap-1.5 mt-0.5">
          <span style={{ color: "var(--s-muted)" }}><Mail size={13} /></span>
          <span className="text-xs truncate" style={{ color: "var(--s-muted)" }}>{displayEmail}</span>
        </div>
        
        {/* Both Last Login and Account Creation Date - always visible on all screen sizes */}
        <div className="flex flex-col gap-0.5 mt-1">
          {isAssistant && lastLoginAt !== undefined && (
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--s-muted)" }}><Clock size={12} /></span>
              <span className="text-xs" style={{ color: "var(--s-muted)" }}>
                Poslednji pristup: <strong style={{ color: "var(--s-text-soft)" }}>{formatDate(lastLoginAt)}</strong>
              </span>
            </div>
          )}
          
          {createdAt && (
            <div className="flex items-center gap-1.5">
              <span style={{ color: "var(--s-muted)" }}><Calendar size={12} /></span>
              <span className="text-xs" style={{ color: "var(--s-muted)" }}>
                Nalog kreiran:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong style={{ color: "var(--s-text-soft)" }}>{formatDate(createdAt)}</strong>
              </span>
            </div>
          )}
        </div>
      </div>
      
      {isActive && (
        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
          style={{ background: "rgba(34,197,94,0.12)", color: "#22c55e" }}>
          <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ background: "#22c55e" }}/>
          Aktivan
        </span>
      )}
    </div>
  );
}