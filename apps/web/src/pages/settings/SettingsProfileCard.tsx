import { useAuth } from "../../features/auth";
import { useNamespace } from "../../i18n/useNamespace";
import { roleLabel } from "../../shared/components/layout/mobile/drawer";
import { latinToCyrillic } from "../../utils/latinToCyrillic";

/** Who these settings belong to: initials, name, role and institution. */
export function SettingsProfileCard() {
  const { user } = useAuth();
  const { t, i18n } = useNamespace("common");
  if (!user) return null;

  const isCyrillic = i18n.language === "sr-Cyrl";
  const localize = (value: string | null | undefined) => (value ? (isCyrillic ? latinToCyrillic(value) : value) : null);
  const initials = `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || "?";
  const institution = localize(user.facultyShortName ?? user.facultyName) ?? localize(user.universityShortName ?? user.universityName);

  return (
    <div className="relative isolate flex items-center gap-3.5 overflow-hidden rounded-2xl border border-border/60 bg-linear-to-b from-ink-300 to-ink-200 p-4 shadow-sm">
      <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 -z-10 size-32 rounded-full bg-primary-300/12 blur-2xl" />
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-txt-1 text-sm font-semibold tracking-wide text-ink-200">
        {initials}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-txt-1">
          {localize(user.firstName)} {localize(user.lastName)}
        </span>
        <span className="mt-1 flex min-w-0 items-center gap-2">
          <span className="shrink-0 rounded-full border border-border bg-ink-200 px-2 py-0.5 text-xs font-semibold text-txt-2">
            {roleLabel(user.role, t)}
          </span>
          {institution ? <span className="truncate text-xs text-txt-3">{institution}</span> : null}
        </span>
      </span>
    </div>
  );
}
