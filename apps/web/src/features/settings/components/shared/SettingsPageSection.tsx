/**
 * One block of a settings section, drawn as its own rounded card: title and short description on
 * top, controls below. `danger` tints the card for irreversible actions such as deactivation.
 */
export function SettingsPageSection({
  title,
  description,
  children,
  danger = false,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <section
      className={`settings-page-section mb-4 rounded-2xl border p-5 shadow-sm last:mb-0 sm:p-6 ${
        danger ? "border-warn/30 bg-warn/4" : "border-border/60 bg-ink-200"
      }`}
    >
      <header className="mb-5">
        <h3 className={`font-display text-base font-semibold ${danger ? "text-warn" : "text-txt-1"}`}>{title}</h3>
        {description ? <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-txt-2">{description}</p> : null}
      </header>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
