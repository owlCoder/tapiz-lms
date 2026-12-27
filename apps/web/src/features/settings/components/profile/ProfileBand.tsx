import { useState } from "react";
import { Button, Check, Copy, Edit, StatusBadge } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { PageLoadingState } from "../../../../shared/components/ui/skeleton/PageLoadingState";
import { formatDateTime } from "../../../../utils/date";
import { latinToCyrillic } from "../../../../utils/latinToCyrillic";
import { useAccountSummary } from "../../hooks/useAccountSummary";
import { SettingsError } from "../shared/SettingsError";
import { AssistantProfileDialog } from "./AssistantProfileDialog";
import { ProfileFact } from "./ProfileFact";
import { StudentProfileDialog } from "./StudentProfileDialog";

/** Whose settings these are, across the top of the page. */
export function ProfileBand() {
  const { t, i18n } = useNamespace("settings");
  const { t: tDashboard } = useNamespace("dashboard");
  const account = useAccountSummary();
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const { user, firstName, lastName, email } = account;

  const cyrillic = i18n.language === "sr-Cyrl";
  const local = (value: string) => (cyrillic ? latinToCyrillic(value) : value);
  const name = local(`${firstName} ${lastName}`.trim()) || "-";
  const initials = `${firstName[0] ?? ""}${lastName[0] ?? ""}`.toUpperCase() || "?";
  const role = account.isSuperAdmin ? t("roles.superAdmin") : account.isFacultyManager ? t("roles.facultyManager") : account.isAssistant ? t("roles.assistant") : t("roles.student");
  const faculty = user?.facultyName ?? user?.facultyShortName;
  const university = user?.universityShortName ?? user?.universityName;
  const institution = [faculty, university].filter((part): part is string => Boolean(part)).map(local).join(" · ");

  const copy = () => {
    void navigator.clipboard.writeText(email).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <section data-help="profile" className="rounded-(--tapiz-radius-card) border border-(--tapiz-card-border) bg-(--tapiz-card-bg) p-4 shadow-(--tapiz-card-shadow)">
      {account.loading ? <PageLoadingState size="compact" /> : account.failed ? (
        <SettingsError message={t("profile.loadError")} retryLabel={t("notifications.retry")} onRetry={account.retry} />
      ) : (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <div className="flex min-w-0 flex-1 basis-72 items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-(--tapiz-accent) text-xl font-bold text-(--tapiz-on-accent)" aria-hidden="true">{initials}</span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2">
                <span className="truncate text-lg font-bold text-txt-1">{name}</span>
                <StatusBadge variant="active" label={role} />
              </p>
              <p className="flex items-center gap-1">
                <span className="truncate text-sm text-txt-2">{email}</span>
                <button
                  type="button"
                  onClick={copy}
                  title={tDashboard(copied ? "profileCard.copied" : "profileCard.copyEmail")}
                  aria-label={tDashboard(copied ? "profileCard.copied" : "profileCard.copyEmail")}
                  className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-txt-3 hover:bg-(--tapiz-hover) hover:text-txt-1"
                >
                  {copied ? <Check size={14} className="text-good" /> : <Copy size={13} />}
                </button>
              </p>
            </div>
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            {institution ? <ProfileFact label={t("account.institutionTitle")} value={institution} /> : null}
            {account.group != null ? <ProfileFact label={t("overview.group")} value={String(account.group)} /> : null}
            {account.lastLoginAt ? <ProfileFact label={tDashboard("profileCard.lastLogin")} value={formatDateTime(account.lastLoginAt)} /> : null}
            {account.createdAt ? <ProfileFact label={tDashboard("profileCard.created")} value={formatDateTime(account.createdAt)} /> : null}
          </dl>
          {account.canEdit ? <Button variant="secondary" icon={<Edit size={15} />} onClick={() => setEditing(true)}>{t("account.editData")}</Button> : null}
        </div>
      )}
      {editing ? (account.isAssistant
        ? <AssistantProfileDialog firstName={firstName} lastName={lastName} email={email === "-" ? "" : email} onClose={() => setEditing(false)} />
        : <StudentProfileDialog firstName={firstName} lastName={lastName} group={account.group} onClose={() => setEditing(false)} />
      ) : null}
    </section>
  );
}
