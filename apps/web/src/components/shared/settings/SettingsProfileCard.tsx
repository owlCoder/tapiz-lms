import { formatDate } from "../../../helpers/settingsDialogHelper";
import { ProfileCardProps } from "../../../types/SettingsDialog";
import { Mail, Clock, Calendar, Copy, Check } from "../../icons";
import { useState } from "react";

export function ProfileCard({
  initials,
  displayName,
  roleLabel,
  displayEmail,
  lastLoginAt,
  createdAt,
  isAssistant,
}: ProfileCardProps) {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    await navigator.clipboard.writeText(displayEmail);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article className="group relative rounded-xl border border-gray-200 bg-white p-4 transition-all duration-200 hover:border-gray-300 hover:shadow-md">
      <div className="flex items-start gap-4">
        {/* Avatar + static assistant indicator */}
        <div className="relative shrink-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-primary-500 to-primary-600 text-sm font-bold text-white shadow-sm transition group-hover:scale-[1.02]">
            {initials}
          </div>
          {isAssistant && (
            <span className="absolute bottom-0 -right-0.5 block h-3 w-3 rounded-full bg-emerald-500" />
          )}
        </div>

        {/* Main content */}
        <div className="min-w-0 flex-1">
          {/* Ime */}
          <h3 className="truncate text-sm font-semibold">
            {displayName}
            
          </h3>

          {/* Uloga – u novom redu */}
          <div className="mt-1">
            <span className="inline-flex items-center rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-primary-700">
              {roleLabel}
            </span>
          </div>

          {/* Email sa kopiranjem */}
          <div className="mt-2 flex items-center gap-2">
            <Mail size={14} className="shrink-0 text-primary-500" />
            <span
              className="truncate text-xs text-gray-600"
              title={displayEmail}
            >
              {displayEmail}
            </span>
            <button
              onClick={copyEmail}
              className="relative ml-auto shrink-0 rounded-md p-1 text-gray-400 transition hover:bg-primary-50 hover:text-primary-600 focus:outline-none"
              aria-label="Kopiraj email adresu"
            >
              {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
              {copied && (
                <span className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-primary-50 px-2 py-1 text-[10px] font-medium shadow-lg">
                  Kopirano!
                </span>
              )}
            </button>
          </div>

          {/* Datumi – prevod na srpski */}
          <div className="mt-3 space-y-1.5 border-t border-gray-300 pt-2.5">
            {isAssistant && lastLoginAt !== undefined && (
              <div className="flex items-center gap-2 text-xs">
                <Clock size={12} className="text-amber-500 " />
                <span>
                  Poslednji pristup:{" "}
                  <time className="font-medium text-gray-800">
                    {formatDate(lastLoginAt)}
                  </time>
                </span>
              </div>
            )}
            {createdAt && (
              <div className="flex items-center gap-2 text-xs">
                <Calendar size={12} className="text-indigo-400" />
                <span>
                  Nalog kreiran:{" "}
                  <time className="font-medium text-gray-700">
                    {formatDate(createdAt)}
                  </time>
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}