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
      className={`settings-page-section mb-5 p-5 last:mb-0 sm:p-6 ${
        danger ? "rounded-2xl border-2 border-warn/40 bg-warn/4" : "tapiz-card"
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
