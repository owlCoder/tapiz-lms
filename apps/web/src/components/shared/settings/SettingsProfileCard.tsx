import { formatDate } from "../../../helpers/settingsDialogHelper";
import { ProfileCardProps } from "../../../types/SettingsDialog";
import { Mail, Clock, Calendar } from "../../icons";

export function ProfileCard({ 
  initials, displayName, roleLabel, displayEmail, 
  lastLoginAt, createdAt, isActive, isAssistant 
}: ProfileCardProps) {
  return (
    <div className="flex items-center gap-3 px-3 py-3 rounded-xl mb-1 bg-white border border-gray-200">
      {/* Avatar */}
      <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0 select-none bg-primary-500">
        {initials}
      </div>

      <div className="flex-1 min-w-0">
        {/* Ime i uloga */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold truncate text-gray-900">{displayName}</span>
          <span className="shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-100 text-primary-700">
            {roleLabel}
          </span>
        </div>

        {/* Email */}
        <div className="flex items-center gap-1.5 mt-0.5">
          <Mail size={13} className="text-gray-500" />
          <span className="text-xs truncate text-gray-500">{displayEmail}</span>
        </div>

        {/* Datumi – uvek vidljivi na svim ekranima */}
        <div className="flex flex-col gap-0.5 mt-1">
          {isAssistant && lastLoginAt !== undefined && (
            <div className="flex items-center gap-1.5">
              <Clock size={12} className="text-gray-500" />
              <span className="text-xs text-gray-500">
                Poslednji pristup: <strong className="text-gray-700">{formatDate(lastLoginAt)}</strong>
              </span>
            </div>
          )}

          {createdAt && (
            <div className="flex items-center gap-1.5">
              <Calendar size={12} className="text-gray-500" />
              <span className="text-xs text-gray-500">
                Nalog kreiran:&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<strong className="text-gray-700">{formatDate(createdAt)}</strong>
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Status aktivnosti */}
      {isActive && (
        <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-50 text-primary-600">
          <span className="w-1.5 h-1.5 rounded-full inline-block bg-primary-500" />
          Aktivan
        </span>
      )}
    </div>
  );
}